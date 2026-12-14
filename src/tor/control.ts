import { createHash } from "node:crypto";
import { createConnection, type Socket } from "node:net";
import { config } from "../config";
import { base32FromBytes, randomBase32 } from "../util";

export type TorReply = { code: number; lines: string[] };

export type TorInfo = {
  version: string;
  bootstrap: number;
  summary: string;
  circuits: number;
  established: boolean;
};

export interface OnionBackend {
  connected: boolean;
  events: string[];
  lastError: string;
  connect(): Promise<void>;
  disconnect(): void;
  addOnion(privateKey?: string): Promise<{ serviceId: string; privateKey: string }>;
  delOnion(serviceId: string): Promise<void>;
  newIdentity(): Promise<void>;
  info(): Promise<TorInfo>;
}

export type TorControlOptions = {
  host?: string;
  port?: number;
  cookiePath?: string;
  password?: string;
};

/** Talks to the Tor daemon control port (protocol 1). */
export class TorControl implements OnionBackend {
  connected = false;
  lastError = "";
  events: string[] = [];

  private readonly endpoint: Required<TorControlOptions>;
  private socket: Socket | null = null;
  private buffer = "";
  private ticket = 0;
  private queue: Promise<unknown> = Promise.resolve();
  private pending: {
    id: number;
    lines: string[];
    data: boolean;
    resolve: (reply: TorReply) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  } | null = null;

  constructor(options: TorControlOptions = {}) {
    this.endpoint = {
      host: options.host ?? config.tor.controlHost,
      port: options.port ?? config.tor.controlPort,
      cookiePath: options.cookiePath ?? config.tor.cookiePath,
      password: options.password ?? config.tor.controlPassword,
    };
  }

  async connect(): Promise<void> {
    if (this.connected && this.socket) return;

    await new Promise<void>((resolve, reject) => {
      const socket = createConnection({
        host: this.endpoint.host,
        port: this.endpoint.port,
      });
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new Error(`Tor control port ${this.endpoint.host}:${this.endpoint.port} did not answer`));
      }, 10_000);

      socket.once("error", (error) => {
        clearTimeout(timer);
        reject(error);
      });
      socket.once("connect", () => {
        clearTimeout(timer);
        socket.setNoDelay(true);
        socket.on("data", (chunk) => this.onData(chunk));
        socket.on("error", (error) => {
          this.lastError = error.message;
        });
        socket.on("close", () => this.onClose());
        this.socket = socket;
        this.connected = true;
        resolve();
      });
    });

    try {
      await this.authenticate();
      this.pushEvent("Connected to the Tor control port");
    } catch (error) {
      this.disconnect();
      throw error;
    }
  }

  disconnect(): void {
    this.connected = false;
    const socket = this.socket;
    this.socket = null;
    if (this.pending) {
      clearTimeout(this.pending.timer);
      this.pending.reject(new Error("Tor control connection closed"));
      this.pending = null;
    }
    socket?.destroy();
  }

  private onClose(): void {
    if (!this.connected) return;
    this.connected = false;
    this.socket = null;
    this.pushEvent("Tor control connection closed");
    if (this.pending) {
      clearTimeout(this.pending.timer);
      this.pending.reject(new Error("Tor control connection closed"));
      this.pending = null;
    }
  }

  private pushEvent(line: string): void {
    this.events.push(line);
    if (this.events.length > 60) this.events.shift();
  }

  private onData(chunk: Buffer | string): void {
    this.buffer += typeof chunk === "string" ? chunk : chunk.toString("utf8");
    let index: number;
    while ((index = this.buffer.indexOf("\r\n")) !== -1) {
      const line = this.buffer.slice(0, index);
      this.buffer = this.buffer.slice(index + 2);
      this.handleLine(line);
    }
    if (this.buffer.length > 2_000_000) this.buffer = "";
  }

  private handleLine(line: string): void {
    if (line.startsWith("650")) {
      this.pushEvent(line.slice(4));
      return;
    }
    const pending = this.pending;
    if (!pending) return;

    if (pending.data) {
      if (line === ".") {
        pending.data = false;
        return;
      }
      const last = pending.lines.length - 1;
      pending.lines[last] = `${pending.lines[last] ?? ""}\n${line}`;
      return;
    }

    const match = /^(\d{3})([-+ ])(.*)$/.exec(line);
    if (!match) return;
    const code = Number(match[1]);
    const kind = match[2];

    if (kind === "-") {
      pending.lines.push(match[3] ?? "");
      return;
    }
    if (kind === "+") {
      pending.lines.push(match[3] ?? "");
      pending.data = true;
      return;
    }

    pending.lines.push(match[3] ?? "");
    clearTimeout(pending.timer);
    this.pending = null;
    pending.resolve({ code, lines: pending.lines });
  }

  private async authenticate(): Promise<void> {
    const protocol = await this.command("PROTOCOLINFO 1");
    if (protocol.code !== 250) throw new Error("Tor control port did not accept PROTOCOLINFO");
    const joined = protocol.lines.join(" ");

    let cookiePath = this.endpoint.cookiePath;
    const cookieMatch = /COOKIEFILE="((?:\\.|[^"])*)"/.exec(joined);
    if (!cookiePath && cookieMatch?.[1]) cookiePath = cookieMatch[1].replace(/\\(.)/g, "$1");

    if (cookiePath && joined.includes("COOKIE")) {
      try {
        const cookie = await Bun.file(cookiePath).arrayBuffer();
        const reply = await this.command(`AUTHENTICATE ${Buffer.from(cookie).toString("hex")}`);
        if (reply.code === 250) return;
      } catch (error) {
        this.lastError = error instanceof Error ? error.message : String(error);
      }
    }

    if (this.endpoint.password) {
      const escaped = this.endpoint.password.replace(/(["\\])/g, "\\$1");
      const reply = await this.command(`AUTHENTICATE "${escaped}"`);
      if (reply.code === 250) return;
    }

    const open = await this.command("AUTHENTICATE");
    if (open.code === 250) return;

    throw new Error(
      "Tor control authentication failed. Set TOR_CONTROL_PASSWORD or point TOR_COOKIE_PATH at the control auth cookie.",
    );
  }

  command(raw: string): Promise<TorReply> {
    const run = () => this.send(raw);
    const next = this.queue.then(run, run);
    this.queue = next.catch(() => undefined);
    return next;
  }

  private send(raw: string): Promise<TorReply> {
    const socket = this.socket;
    if (!socket || !this.connected) return Promise.reject(new Error("Tor control is not connected"));
    if (this.pending) return Promise.reject(new Error("Tor control is busy"));

    const id = ++this.ticket;
    return new Promise<TorReply>((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending?.id !== id) return;
        this.pending = null;
        reject(new Error(`Tor command timed out: ${raw.split(" ")[0]}`));
      }, 25_000);
      this.pending = { id, lines: [], data: false, resolve, reject, timer };
      socket.write(`${raw}\r\n`);
    });
  }

  async addOnion(privateKey?: string): Promise<{ serviceId: string; privateKey: string }> {
    const target = `${config.onionTargetHost}:${config.onionTargetPort}`;
    const command = `ADD_ONION ${privateKey ?? "NEW:ED25519-V3"} Flags=Detach Port=80,${target} Port=443,${target}`;
    const reply = await this.command(command);
    if (reply.code !== 250) {
      throw new Error(reply.lines.filter(Boolean).join(" ") || "Tor rejected the onion service");
    }
    const serviceId = reply.lines.find((line) => line.startsWith("ServiceID="))?.slice("ServiceID=".length);
    if (!serviceId) throw new Error("Tor did not return a service id");
    const returned =
      reply.lines.find((line) => line.startsWith("PrivateKey="))?.slice("PrivateKey=".length) ?? privateKey ?? "";
    return { serviceId, privateKey: returned };
  }

  async delOnion(serviceId: string): Promise<void> {
    if (!this.connected) return;
    const reply = await this.command(`DEL_ONION ${serviceId}`);
    if (reply.code !== 250 && reply.code !== 552) {
      throw new Error(reply.lines.join(" ") || "Tor could not remove the onion service");
    }
  }

  async newIdentity(): Promise<void> {
    const reply = await this.command("SIGNAL NEWNYM");
    if (reply.code !== 250) throw new Error(reply.lines.join(" ") || "Tor rejected the signal");
    this.pushEvent("New identity requested: circuits were replaced");
  }

  async info(): Promise<TorInfo> {
    const reply = await this.command(
      "GETINFO version status/bootstrap-phase status/circuit-established circuit-status",
    );
    if (reply.code !== 250) throw new Error(reply.lines.join(" ") || "Tor did not answer GETINFO");

    const version = reply.lines.find((line) => line.startsWith("version="))?.slice("version=".length) ?? "";
    const phase = reply.lines.find((line) => line.startsWith("status/bootstrap-phase=")) ?? "";
    const bootstrap = Number(/PROGRESS=(\d+)/.exec(phase)?.[1] ?? 0);
    const summary = /SUMMARY="([^"]*)"/.exec(phase)?.[1] ?? "";
    const established = reply.lines.includes("status/circuit-established=1");
    const circuitIndex = reply.lines.findIndex((line) => line.startsWith("circuit-status="));
    let circuits = 0;
    if (circuitIndex >= 0) {
      // GETINFO returns circuit-status as one multi-line block.
      const block = reply.lines.slice(circuitIndex).join("\n");
      for (const line of block.split("\n")) {
        if (/\sBUILT\s/.test(` ${line.trim()} `)) circuits += 1;
      }
    }
    return { version, bootstrap, summary, circuits, established };
  }
}

/** Development stand-in. Onion addresses are not reachable; browsing stays disabled. */
export class MockTor implements OnionBackend {
  connected = true;
  lastError = "";
  events: string[] = ["Simulation mode: no Tor daemon is running."];

  async connect(): Promise<void> {}
  disconnect(): void {}

  async addOnion(privateKey?: string): Promise<{ serviceId: string; privateKey: string }> {
    const key =
      privateKey ??
      `ED25519-V3:${Buffer.from(crypto.getRandomValues(new Uint8Array(64))).toString("base64").replace(/=+$/, "")}`;
    // Real Tor derives the service id from the key. Do the same, so pause and
    // resume keep the address and the fake data behaves like the real thing.
    const digest = createHash("sha256").update(key).digest();
    const serviceId = base32FromBytes(new Uint8Array(digest), 56);
    this.events.push(`Simulated onion service ${randomBase32(8)}… created`);
    if (this.events.length > 60) this.events.shift();
    return { serviceId, privateKey: key };
  }

  async delOnion(): Promise<void> {}

  async newIdentity(): Promise<void> {
    this.events.push("New identity requested (simulation)");
  }

  async info(): Promise<TorInfo> {
    return {
      version: "0.4.8.0 (simulation)",
      bootstrap: 100,
      summary: "Simulation mode - set TOR_MOCK=0 for a real daemon",
      circuits: 3,
      established: true,
    };
  }
}

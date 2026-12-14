import { config } from "../config";

/**
 * Minimal HTTP client that reaches the target through the Tor SOCKS5 proxy.
 *
 * Bun's fetch only speaks HTTP proxies, so browsing through Tor needs its own
 * tunnel. TCP and TLS both go over Bun.connect(), and SOCKS5 keeps the host
 * name (ATYP=3), so .onion names are resolved by Tor and never leak to DNS.
 */

type Bytes = Uint8Array<ArrayBuffer>;

export type SocksRequestOptions = {
  method?: string;
  headers?: HeadersInit;
  body?: Uint8Array | null;
  timeoutMs?: number;
};

const SOCKS_ERRORS: Record<number, string> = {
  1: "general SOCKS server failure",
  2: "connection not allowed by the ruleset",
  3: "network unreachable",
  4: "host unreachable",
  5: "connection refused by the destination",
  6: "TTL expired",
  7: "command not supported",
  8: "address type not supported",
};

function copy(value: Uint8Array | ArrayBuffer): Bytes {
  return value instanceof Uint8Array ? new Uint8Array(value) : new Uint8Array(value);
}

function concat(parts: Uint8Array[]): Bytes {
  const total = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const out = new Uint8Array(new ArrayBuffer(total));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return out;
}

function buildRequest(target: URL, options: SocksRequestOptions): Bytes {
  const headers = new Headers(options.headers);
  headers.set("host", target.host);
  headers.set("connection", "close");
  if (!headers.has("accept-encoding")) headers.set("accept-encoding", "identity");
  const body = options.body ? copy(options.body) : null;
  if (body) headers.set("content-length", String(body.byteLength));
  if (body && !headers.has("content-type")) headers.set("content-type", "application/x-www-form-urlencoded");

  const lines: string[] = [`${options.method ?? "GET"} ${target.pathname}${target.search} HTTP/1.1`];
  headers.forEach((value, name) => lines.push(`${name}: ${value}`));
  const head = new TextEncoder().encode(`${lines.join("\r\n")}\r\n\r\n`);
  if (!body) return head;
  return concat([head, body]);
}

function dechunk(input: Bytes): Bytes {
  const parts: Uint8Array[] = [];
  let offset = 0;
  while (offset < input.byteLength) {
    let lineEnd = offset;
    while (lineEnd < input.byteLength - 1 && !(input[lineEnd] === 13 && input[lineEnd + 1] === 10)) lineEnd += 1;
    if (lineEnd >= input.byteLength - 1) break;
    const sizeText = new TextDecoder().decode(input.subarray(offset, lineEnd)).split(";")[0]!.trim();
    const size = Number.parseInt(sizeText, 16);
    if (!Number.isFinite(size) || size <= 0) break;
    const start = lineEnd + 2;
    parts.push(input.subarray(start, start + size));
    offset = start + size + 2;
  }
  return concat(parts);
}

async function decodeBody(body: Bytes, encoding: string): Promise<Bytes> {
  const kind = encoding.toLowerCase().trim();
  if (!body.byteLength || !kind || kind === "identity") return body;
  try {
    if (kind === "gzip" || kind === "x-gzip") return copy(Bun.gunzipSync(body));
    if (kind === "deflate") return copy(Bun.inflateSync(body));
  } catch {
    return body;
  }
  return body;
}

async function toResponse(raw: Bytes): Promise<Response> {
  let split = -1;
  for (let index = 0; index < raw.byteLength - 3; index++) {
    if (raw[index] === 13 && raw[index + 1] === 10 && raw[index + 2] === 13 && raw[index + 3] === 10) {
      split = index;
      break;
    }
  }
  if (split < 0) throw new Error("The server closed the connection without a response");

  const head = new TextDecoder("latin1").decode(raw.subarray(0, split));
  const lines = head.split("\r\n");
  const statusMatch = /^HTTP\/\d(?:\.\d)?\s+(\d{3})/.exec(lines[0] ?? "");
  if (!statusMatch) throw new Error("The server sent an invalid HTTP response");
  const status = Number(statusMatch[1]);

  const headers = new Headers();
  for (const line of lines.slice(1)) {
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    try {
      headers.append(line.slice(0, colon).trim(), line.slice(colon + 1).trim());
    } catch {
      // Skip a header the platform rejects.
    }
  }

  let body: Bytes = raw.subarray(split + 4);
  if ((headers.get("transfer-encoding") ?? "").toLowerCase().includes("chunked")) {
    body = dechunk(body);
    headers.delete("transfer-encoding");
  }
  const encoding = headers.get("content-encoding") ?? "";
  if (encoding && encoding.toLowerCase() !== "identity") {
    body = await decodeBody(body, encoding);
    headers.delete("content-encoding");
  }
  headers.delete("connection");
  headers.set("content-length", String(body.byteLength));

  const nullBody = status === 204 || status === 304 || status === 101;
  return new Response(nullBody ? null : body, { status, headers });
}

export async function socksHttpRequest(target: URL, options: SocksRequestOptions = {}): Promise<Response> {
  const host = target.hostname.replace(/^\[|\]$/g, "");
  const secure = target.protocol === "https:";
  const port = Number(target.port || (secure ? 443 : 80));
  const timeoutMs = options.timeoutMs ?? 45_000;
  const isOnion = host.endsWith(".onion");

  return await new Promise<Response>((resolve, reject) => {
    let socket: Bun.Socket | null = null;
    let settled = false;
    let phase: "greeting" | "connect" | "http" | "tls" = "greeting";
    let buffer: Bytes = new Uint8Array(0);
    let request: Bytes | null = null;
    const chunks: Uint8Array[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;

    const stop = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      try {
        socket?.terminate();
      } catch {
        // Already closed.
      }
    };

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      stop();
      reject(error);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      stop();
      toResponse(concat(chunks)).then(resolve, reject);
    };

    const handle = (current: Bun.Socket, data: Uint8Array) => {
      if (settled || phase === "tls") return;
      buffer = concat([buffer, copy(data)]);

      if (phase === "greeting") {
        if (buffer.byteLength < 2) return;
        if (buffer[0] !== 5 || buffer[1] !== 0) return fail(new Error("The Tor SOCKS proxy refused the connection"));
        buffer = buffer.subarray(2);

        const hostBytes = new TextEncoder().encode(host);
        if (hostBytes.byteLength > 255) return fail(new Error("Host name is too long"));
        const connect = new Uint8Array(new ArrayBuffer(7 + hostBytes.byteLength));
        connect[0] = 5;
        connect[1] = 1;
        connect[2] = 0;
        connect[3] = 3;
        connect[4] = hostBytes.byteLength;
        connect.set(hostBytes, 5);
        connect[5 + hostBytes.byteLength] = (port >> 8) & 0xff;
        connect[6 + hostBytes.byteLength] = port & 0xff;
        phase = "connect";
        current.write(connect);
      }

      if (phase === "connect") {
        if (buffer.byteLength < 5) return;
        if (buffer[0] !== 5) return fail(new Error("The Tor SOCKS proxy sent an invalid reply"));
        if (buffer[1] !== 0) {
          return fail(new Error(SOCKS_ERRORS[buffer[1] ?? 0] ?? "Tor could not reach that address"));
        }
        const atyp = buffer[3];
        const addressLength = atyp === 1 ? 4 : atyp === 4 ? 16 : atyp === 3 ? 1 + (buffer[4] ?? 0) : -1;
        if (addressLength < 0) return fail(new Error("The Tor SOCKS proxy sent an invalid address"));
        const replyLength = 4 + addressLength + 2;
        if (buffer.byteLength < replyLength) return;
        const leftover = buffer.subarray(replyLength);
        buffer = new Uint8Array(0);
        phase = "http";
        request = buildRequest(target, options);
        if (leftover.byteLength > 0) chunks.push(leftover);

        if (secure) {
          phase = "tls";
          try {
            current.upgradeTLS({
              tls: { serverName: host, rejectUnauthorized: !isOnion },
              socket: {
                open: (tlsSocket) => {
                  if (request) tlsSocket.write(request);
                },
                data: (_tls, chunk) => {
                  chunks.push(copy(chunk));
                },
                close: finish,
                error: (_tls, error) => fail(error instanceof Error ? error : new Error(String(error))),
                connectError: (_tls, error) => fail(error instanceof Error ? error : new Error(String(error))),
              },
            });
          } catch (error) {
            fail(error instanceof Error ? error : new Error(String(error)));
          }
        } else {
          current.write(request);
        }
        return;
      }

      chunks.push(copy(data));
    };

    timer = setTimeout(() => fail(new Error("The Tor request timed out")), timeoutMs);

    Bun.connect({
      hostname: config.tor.socksHost,
      port: config.tor.socksPort,
      socket: {
        data: (current, data) => handle(current, data),
        close: () => {
          if (secure && phase === "tls") return;
          finish();
        },
        error: (_current, error) => fail(error instanceof Error ? error : new Error(String(error))),
        connectError: (_current, error) => fail(error instanceof Error ? error : new Error(String(error))),
        timeout: () => fail(new Error("The Tor SOCKS connection timed out")),
      },
    })
      .then((current) => {
        socket = current;
        if (settled) {
          current.terminate();
          return;
        }
        current.write(new Uint8Array([5, 1, 0]));
      })
      .catch((error) => fail(error instanceof Error ? error : new Error(String(error))));
  });
}

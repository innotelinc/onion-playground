import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type AddressInfo, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Exercises the real control-port client against a fake Tor daemon, so the
 * command framing, authentication and reply parsing are covered without Tor.
 */

const COOKIE_BYTES = Buffer.from("fake-control-cookie");
const SERVICE_ID = "a".repeat(56);
const PRIVATE_KEY = "ED25519-V3:fake-private-key";

const cookieDir = mkdtempSync(join(tmpdir(), "op-tor-"));
const cookiePath = join(cookieDir, "control.authcookie");
writeFileSync(cookiePath, COOKIE_BYTES);

const sockets: Socket[] = [];

function respond(line: string): string {
  if (line.startsWith("PROTOCOLINFO")) {
    return (
      "250-PROTOCOLINFO 1\r\n" +
      `250-AUTH METHODS=COOKIE,SAFECOOKIE COOKIEFILE="${cookiePath}"\r\n` +
      '250-VERSION Tor="0.4.8.9"\r\n' +
      "250 OK\r\n"
    );
  }
  if (line === `AUTHENTICATE ${COOKIE_BYTES.toString("hex")}`) return "250 OK\r\n";
  if (line.startsWith("AUTHENTICATE")) return "515 Authentication failed\r\n";
  if (line.startsWith("ADD_ONION")) {
    if (line.includes("BADKEY")) return "512 Invalid key\r\n";
    return `250-ServiceID=${SERVICE_ID}\r\n250-PrivateKey=${PRIVATE_KEY}\r\n250 OK\r\n`;
  }
  if (line.startsWith("GETINFO")) {
    return (
      "250-version=0.4.8.9\r\n" +
      '250-status/bootstrap-phase=NOTICE BOOTSTRAP PROGRESS=100 TAG=done SUMMARY="Done"\r\n' +
      "250-status/circuit-established=1\r\n" +
      "250+circuit-status=\r\n" +
      "1 BUILT $AAAA,$BBBB,$CCCC PURPOSE=GENERAL\r\n" +
      "2 BUILT $DDDD,$EEEE PURPOSE=GENERAL\r\n" +
      "3 EXTENDED $FFFF PURPOSE=GENERAL\r\n" +
      ".\r\n" +
      "250 OK\r\n"
    );
  }
  if (line.startsWith("SIGNAL NEWNYM") || line.startsWith("DEL_ONION")) return "250 OK\r\n";
  return "510 Unrecognized command\r\n";
}

const server = createServer((socket) => {
  sockets.push(socket);
  let buffer = "";
  socket.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    let index: number;
    while ((index = buffer.indexOf("\r\n")) !== -1) {
      const line = buffer.slice(0, index);
      buffer = buffer.slice(index + 2);
      socket.write(respond(line));
    }
  });
});

let TorControl: typeof import("../src/tor/control").TorControl;
let controlOptions: { host: string; port: number; cookiePath: string };

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  controlOptions = { host: "127.0.0.1", port, cookiePath };
  TorControl = (await import("../src/tor/control")).TorControl;
});

afterAll(() => {
  for (const socket of sockets) socket.destroy();
  server.close();
});

test("authenticates with the control cookie and reads status", async () => {
  const control = new TorControl(controlOptions);
  await control.connect();
  expect(control.connected).toBe(true);

  const info = await control.info();
  expect(info.bootstrap).toBe(100);
  expect(info.version).toBe("0.4.8.9");
  expect(info.established).toBe(true);
  expect(info.circuits).toBe(2);
  expect(info.summary).toBe("Done");

  control.disconnect();
  expect(control.connected).toBe(false);
});

test("creates and restores a service from its private key", async () => {
  const control = new TorControl(controlOptions);
  await control.connect();

  const created = await control.addOnion();
  expect(created.serviceId).toBe(SERVICE_ID);
  expect(created.privateKey).toBe(PRIVATE_KEY);

  const restored = await control.addOnion(created.privateKey);
  expect(restored.serviceId).toBe(created.serviceId);

  await control.newIdentity();
  await control.delOnion(created.serviceId);
  control.disconnect();
});

test("surfaces a rejected command", async () => {
  const control = new TorControl(controlOptions);
  await control.connect();
  await expect(control.addOnion("BADKEY")).rejects.toThrow(/Invalid key/);
  control.disconnect();
});

test("rejects commands while disconnected", async () => {
  const control = new TorControl(controlOptions);
  await expect(control.info()).rejects.toThrow(/not connected/);
});

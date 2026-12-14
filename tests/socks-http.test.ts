import { afterAll, describe, expect, test } from "bun:test";

const CERT = `-----BEGIN CERTIFICATE-----
MIIDCTCCAfGgAwIBAgIUI8bB50yr9zIjj12gajZCE1ZRhQQwDQYJKoZIhvcNAQEL
BQAwFDESMBAGA1UEAwwJbG9jYWxob3N0MB4XDTI2MTIxNDE1MTIxMFoXDTM2MTIx
MTE1MTIxMFowFDESMBAGA1UEAwwJbG9jYWxob3N0MIIBIjANBgkqhkiG9w0BAQEF
AAOCAQ8AMIIBCgKCAQEAxga3wptUHLZ+obhBfUUoSowX6PHsociPUffC7A5n+hVe
iAKEz52w6jptxbtPmcCyoeGq0DxzS/YvNK4FjabvC0v9b02RDPxucjLcF2F0ed/D
xuCBIIzC9BlPwWUAQaq4DHJ0mDx/ov278uDs8J1JiBBSFLB+bhdc1Zj9TtSThtqj
k01QjucvdoWcdJNoSpMkBis3GCkc9C/VCHs9Qt6mPNJ5lTBCehAieKPgUUekCEy8
EV5ld2QqXonxfGuIKEv4XP7A4QOacT/nDRMfDWxTYDuJwHa0mO76wUWPvKbaGTBC
sCzoCuS0l/xK4r6YuFw3QWRW2D8dOsIOXicf2AAs+QIDAQABo1MwUTAdBgNVHQ4E
FgQU/I0FSo2rUHVrKZuHZoOCiazCluUwHwYDVR0jBBgwFoAU/I0FSo2rUHVrKZuH
ZoOCiazCluUwDwYDVR0TAQH/BAUwAwEB/zANBgkqhkiG9w0BAQsFAAOCAQEAfWvQ
+akMGku10PLEoCCOq3hRKBMFNxFSO8h3C3hErlsdftklDO07Qyn52l0Wl4MUKsec
oSuBsVM02IBBebbu7VSfykcRKT7i4YwJz5Urekqs3WgG3fxOIBRbaSdnQGHiTdQV
MJsvPcjDNV5lSyjBE3HLyXNFYg+/S0MeF4bqj2N6C/W022bm9jweyhkv2heKWI5F
Kp98JW2s+Ua74xBfkkE7XIC9M/gZGF1NWx5X2fSANeA3CbJ+3XEhy5IK9Tf+jfEA
/2pfRbxzf/LGMvKQHmJdOYjZxap42X2rKyikrEbRfPiPrtcOPXoqzE5jFN8DFwms
PqCXTK/8bDurz/PaTw==
-----END CERTIFICATE-----`;

const KEY = `-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQDGBrfCm1Qctn6h
uEF9RShKjBfo8eyhyI9R98LsDmf6FV6IAoTPnbDqOm3Fu0+ZwLKh4arQPHNL9i80
rgWNpu8LS/1vTZEM/G5yMtwXYXR538PG4IEgjML0GU/BZQBBqrgMcnSYPH+i/bvy
4OzwnUmIEFIUsH5uF1zVmP1O1JOG2qOTTVCO5y92hZx0k2hKkyQGKzcYKRz0L9UI
ez1C3qY80nmVMEJ6ECJ4o+BRR6QITLwRXmV3ZCpeifF8a4goS/hc/sDhA5pxP+cN
Ex8NbFNgO4nAdrSY7vrBRY+8ptoZMEKwLOgK5LSX/Erivpi4XDdBZFbYPx06wg5e
Jx/YACz5AgMBAAECggEAI31IOR0P176AFtkYCYyXojaVwWZ8D2mLf/fsi9QwH8Jt
KOh0p2W+M1gp3K5LX4WIrhjsvTmcOzCheKo4bhDNFgP2JVisJnzmCVrilWEemAn5
gv6wvaXkeY1AvSrt/xbKudZYXYE4KbyaDrbvV9cEetlb8H/KBM50kYZD3XkdAGWF
Ags1mm8IktPVG+d/2P0FUr3anmUZA0B7z3KNVlElEP8m2roGMdT+ydl8WSGBt6pt
bSQ0Tsczajt7uM9fWe8I9/LGVvfzjeA2Rn81dpz6tCwH4nBxH1It+XUW3Dwi0AYb
JdJOui9++i5IZeSxd+fvEsUeAh0msUs/78BRAerE9QKBgQD8QerEmWTjXIoR238O
QWp6B5EleXHhK5mfPectrkdj13pmNvgfLWlyVIzvjWYJVsM1VzmKpL2rmuXXzpxX
PBVviEsKxW/c8Hh5hkrggwJurDBvXqp/fHFrfxQKwNuQIIjKP7790+g2E6H/r7jS
qcQhuM437empWB6rU1Ntw/V2JQKBgQDI9tQbOgySO7mTubCBBK1bZdGPJLf0bpiu
v/5yVIyMlMGvqijLkWnbrS+rU2wa56zo/6B9DoCLRs/UYgcjVkv+rU+tddVpRqdw
WDLubYCgDENhFAGE7ZnAdcy0sYj5M9wFvpitfFeG/II2I/cGtRXWO77pVIgUBaTY
/zyghZ1xRQKBgE3THFX5KSoH88Tcng9M2Ue6q+oO1LZuWB/L3lW2jencobOFQ/mC
biTKtwx06ET7UpBTT7pZZvbZfA2ffZZgQBC/0L8K+J8GRXTgnJs1b/uq/epuH1Xj
k65hb1J9+380ul8DWa4/wUVluzYCBZhgrdTliiGxMcSAHj4nH/ceXM1NAoGAGZCU
wPXsfXnNjMZVdsQyjWrxcqU4JYcgMzLHWqH40zVlQkSCNgtEjSaF5uSQ3wdTzrwe
HWqH3a/fZmQmBk/HERnZBfb0dBUB3d/KctxJPZLxy1qxKsjTA1G4/c+L3i/DsJNj
dsZXmBttMRf4J8lHgt5M1f/j47AoHVayzrTQp4UCgYAxWeoDngF1Z3C85SdAhKD3
XlT3KXG2kHKRCPTVWz9yPyD3D8U+NnlAF4nqvBkBTf3793fU+2c6Uqs1tP/2PDe5
MpgyCZIEh8VcL48Yqt+Wzo95nWqqI4uf1wTtE8rADYSJ5Y+g4UB8rVVDh5BXmcYp
plwHdZK2lITmJ1nIeI4r6g==
-----END PRIVATE KEY-----`;

type Connection = { buffer: Buffer; phase: "greeting" | "connect" | "pipe"; upstream: Bun.Socket | null };

const socksServer = Bun.listen<Connection>({
  hostname: "127.0.0.1",
  port: 0,
  socket: {
    open(socket) {
      socket.data = { buffer: Buffer.alloc(0), phase: "greeting", upstream: null };
    },
    data(socket, chunk) {
      const state = socket.data;
      if (state.phase === "pipe") {
        state.upstream?.write(chunk);
        return;
      }
      state.buffer = Buffer.concat([state.buffer, Buffer.from(chunk)]);
      if (state.phase === "greeting") {
        if (state.buffer.length < 3) return;
        state.buffer = state.buffer.subarray(3);
        state.phase = "connect";
        socket.write(Buffer.from([5, 0]));
      }
      if (state.phase === "connect") {
        if (state.buffer.length < 5) return;
        const atyp = state.buffer[3];
        const addressLength = atyp === 3 ? 1 + (state.buffer[4] ?? 0) : atyp === 1 ? 4 : 16;
        const total = 4 + addressLength + 2;
        if (state.buffer.length < total) return;
        const port = state.buffer.readUInt16BE(total - 2);
        const rest = state.buffer.subarray(total);
        state.buffer = Buffer.alloc(0);
        state.phase = "pipe";
        Bun.connect({
          hostname: "127.0.0.1",
          port,
          socket: {
            data: (_upstream, data) => socket.write(data),
            close: () => socket.end(),
            error: () => {},
            connectError: () => {},
          },
        })
          .then((upstream) => {
            state.upstream = upstream;
            socket.write(Buffer.from([5, 0, 0, 1, 0, 0, 0, 0, 0, 0]));
            if (rest.length > 0) upstream.write(rest);
          })
          .catch(() => {
            socket.end(Buffer.from([5, 5, 0, 1, 0, 0, 0, 0, 0, 0]));
          });
      }
    },
    close(socket) {
      socket.data.upstream?.terminate();
    },
    error() {},
    drain() {},
  },
});

const httpServer = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/plain") return new Response("hello onion", { headers: { "content-type": "text/plain" } });
    if (url.pathname === "/redirect") return new Response(null, { status: 302, headers: { location: "/plain" } });
    if (url.pathname === "/gzip") {
      return new Response(Bun.gzipSync(new TextEncoder().encode("compressed onion")), {
        headers: { "content-type": "text/plain", "content-encoding": "gzip" },
      });
    }
    if (url.pathname === "/echo") {
      const body = await request.text();
      return new Response(`method=${request.method} body=${body} length=${request.headers.get("content-length")}`);
    }
    return new Response("not found", { status: 404 });
  },
});

const httpsServer = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  tls: { key: KEY, cert: CERT },
  fetch() {
    return new Response("secure onion");
  },
});

const chunkedServer = Bun.listen({
  hostname: "127.0.0.1",
  port: 0,
  socket: {
    data(socket) {
      socket.write("HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\nContent-Type: text/plain\r\n\r\n6\r\nhello \r\n5\r\nworld\r\n0\r\n\r\n");
      socket.end();
    },
    open() {},
    close() {},
    error() {},
    drain() {},
  },
});

const silentServer = Bun.listen({
  hostname: "127.0.0.1",
  port: 0,
  socket: { data() {}, open() {}, close() {}, error() {}, drain() {} },
});

process.env.TOR_MOCK = "0";
process.env.TOR_SOCKS_HOST = "127.0.0.1";
process.env.TOR_SOCKS_PORT = String(socksServer.port);

const { torFetch } = await import("../src/tor/fetch");

afterAll(() => {
  delete process.env.TOR_SOCKS_HOST;
  delete process.env.TOR_SOCKS_PORT;
  socksServer.stop(true);
  httpServer.stop(true);
  httpsServer.stop(true);
  chunkedServer.stop(true);
  silentServer.stop(true);
});

describe("SOCKS5 HTTP client", () => {
  test("GET over plain HTTP", async () => {
    const response = await torFetch(`http://test.onion:${httpServer.port}/plain`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain");
    expect(await response.text()).toBe("hello onion");
  });

  test("decodes a chunked body", async () => {
    const response = await torFetch(`http://test.onion:${chunkedServer.port}/`);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("hello world");
  });

  test("decodes a gzip body", async () => {
    const response = await torFetch(`http://test.onion:${httpServer.port}/gzip`);
    expect(response.headers.get("content-encoding")).toBeNull();
    expect(await response.text()).toBe("compressed onion");
  });

  test("posts a body", async () => {
    const response = await torFetch(`http://test.onion:${httpServer.port}/echo`, {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "ping",
    });
    expect(await response.text()).toBe("method=POST body=ping length=4");
  });

  test("passes redirects through untouched", async () => {
    const response = await torFetch(`http://test.onion:${httpServer.port}/redirect`);
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/plain");
  });

  test("speaks TLS to an onion host", async () => {
    const response = await torFetch(`https://test.onion:${httpsServer.port}/`);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("secure onion");
  });

  test("times out an unresponsive server", async () => {
    const started = Date.now();
    await expect(torFetch(`http://test.onion:${silentServer.port}/`, { timeoutMs: 300 })).rejects.toThrow(/timed out/);
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  test("reports a refused onion", async () => {
    await expect(torFetch(`http://test.onion:1/`, { timeoutMs: 3_000 })).rejects.toThrow(/refused/);
  });
});

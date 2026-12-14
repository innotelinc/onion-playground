import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");

const num = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const config = {
  root: ROOT,
  dataDir: resolve(process.env.DATA_DIR ?? join(ROOT, "data")),
  publicDir: join(ROOT, "public"),
  port: num(process.env.PORT, 3000),
  host: process.env.HOST ?? "0.0.0.0",
  publicPort: num(process.env.PUBLIC_PORT, 3001),
  onionTargetHost: process.env.ONION_TARGET_HOST ?? "127.0.0.1",
  onionTargetPort: num(process.env.ONION_TARGET_PORT, num(process.env.PUBLIC_PORT, 3001)),
  adminPassword: process.env.ADMIN_PASSWORD ?? "",
  mock: process.env.TOR_MOCK === "1",
  tor: {
    socksHost: process.env.TOR_SOCKS_HOST ?? "127.0.0.1",
    socksPort: num(process.env.TOR_SOCKS_PORT, 9050),
    controlHost: process.env.TOR_CONTROL_HOST ?? "127.0.0.1",
    controlPort: num(process.env.TOR_CONTROL_PORT, 9051),
    controlPassword: process.env.TOR_CONTROL_PASSWORD ?? "",
    cookiePath: process.env.TOR_COOKIE_PATH ?? "",
  },
  maxProxyBytes: num(process.env.MAX_PROXY_BYTES, 12 * 1024 * 1024),
  healthIntervalMs: num(process.env.HEALTH_INTERVAL_MS, 5 * 60 * 1000),
  version: "1.0.0",
} as const;

export function isSecureRequest(req: Request): boolean {
  const proto = (req.headers.get("x-forwarded-proto") ?? "").split(",")[0]?.trim();
  return proto === "https";
}

export function publicHost(req: Request): string {
  return (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(",")[0]!.trim();
}

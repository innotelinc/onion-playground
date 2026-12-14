import { join } from "node:path";
import { handleApi } from "./api";
import { ensureAdminPassword, isAuthenticated } from "./auth";
import { config } from "./config";
import { db, getPageByPath, getSite, normalisePath } from "./db";
import { mimeFor } from "./mime";
import { handlePublic, previewResponse } from "./publicSite";
import { tor } from "./tor/manager";
import { fail, json } from "./util";

const ADMIN_CSP =
  "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; " +
  "script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; " +
  "connect-src 'self'; frame-src 'self'";

function harden(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "no-referrer");
  if (!headers.has("content-security-policy")) headers.set("content-security-policy", ADMIN_CSP);
  headers.set("x-frame-options", "SAMEORIGIN");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function serveStatic(pathname: string): Promise<Response | null> {
  if (pathname.includes("..") || pathname.includes("\\") || pathname.includes("\0")) return null;
  const relative = pathname === "/" ? "index.html" : pathname.slice(1);
  if (!/^[a-zA-Z0-9._/-]+$/.test(relative)) return null;
  const file = Bun.file(join(config.publicDir, relative));
  if (!(await file.exists())) return null;
  return new Response(file, {
    headers: {
      "content-type": mimeFor(relative),
      "cache-control": relative === "index.html" ? "no-store" : "public, max-age=60",
    },
  });
}

async function adminFetch(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const pathname = url.pathname;

  if (pathname === "/healthz") {
    return json({ ok: true, version: config.version, tor: tor.state.connected, mock: config.mock });
  }

  if (pathname.startsWith("/api/") || pathname === "/proxy" || pathname.startsWith("/p/")) {
    return harden(await handleApi(req));
  }

  if (pathname.startsWith("/preview/")) {
    if (!isAuthenticated(req)) return Response.redirect(new URL("/", req.url).toString(), 302);
    const [, , siteId = "", ...rest] = pathname.split("/");
    const site = getSite(siteId);
    if (!site) return fail(404, "Site not found");
    const restPath = `/${rest.join("/")}`;
    return harden(previewResponse(site, restPath, req.method));
  }

  const asset = await serveStatic(pathname);
  if (asset) return harden(asset);

  if (!pathname.includes(".")) {
    const index = await serveStatic("/");
    if (index) return harden(index);
  }

  return harden(fail(404, "Not found"));
}

const passwordInfo = ensureAdminPassword();

const admin = Bun.serve({
  port: config.port,
  hostname: config.host,
  maxRequestBodySize: 16 * 1024 * 1024,
  async fetch(req) {
    try {
      return await adminFetch(req);
    } catch (error) {
      console.error("[admin]", error);
      return fail(500, "The server hit an unexpected error");
    }
  },
  error(error) {
    console.error("[admin]", error);
    return fail(500, "The server hit an unexpected error");
  },
});

let publicServer: ReturnType<typeof Bun.serve> | null = null;
if (config.publicPort !== config.port) {
  publicServer = Bun.serve({
    port: config.publicPort,
    hostname: "127.0.0.1",
    async fetch(req) {
      try {
        return await handlePublic(req);
      } catch (error) {
        console.error("[onion]", error);
        return new Response("Internal error", { status: 500 });
      }
    },
  });
}

await tor.start();

const line = "─".repeat(58);
console.log(`\n${line}`);
console.log(`  Onion Playground ${config.version}`);
console.log(`${line}`);
console.log(`  Admin panel   http://127.0.0.1:${admin.port}`);
console.log(`  Onion target  http://127.0.0.1:${config.publicPort} (internal)`);
console.log(
  `  Tor           socks ${config.tor.socksHost}:${config.tor.socksPort} · control ${config.tor.controlHost}:${config.tor.controlPort}`,
);
console.log(`  Mode          ${config.mock ? "SIMULATION (TOR_MOCK=1) - no Tor daemon" : "live Tor"}`);
console.log(`  Tor state     ${tor.state.connected ? "connected" : `not connected: ${tor.state.error}`}`);
console.log(`  Data          ${config.dataDir}`);
if (passwordInfo.generated) {
  console.log(`${line}`);
  console.log(`  First start: generated admin password`);
  console.log(`  ${passwordInfo.password}`);
  console.log(`  Saved to ${join(config.dataDir, "admin-password.txt")}`);
  console.log(`  Change it in Settings after you sign in.`);
}
console.log(`${line}\n`);

function shutdown(signal: string): void {
  console.log(`\n${signal}: closing`);
  tor.stop();
  admin.stop(true);
  publicServer?.stop(true);
  try {
    db.close();
  } catch {
    // ignore
  }
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

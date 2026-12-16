import QRCode from "qrcode";
import {
  addBookmark,
  addHistory,
  clearHistory,
  createAsset,
  createPage,
  createSite,
  deleteAsset,
  deleteBookmark,
  deletePage,
  deleteSite,
  getAsset,
  getAssetByName,
  getPage,
  getPageByPath,
  getSite,
  listActivity,
  listAssets,
  listBookmarks,
  listHistory,
  listPages,
  listSites,
  logActivity,
  normalisePath,
  recordVisit,
  updatePage,
  updateSite,
  visitSummary,
} from "./db";
import {
  checkPassword,
  clearFailures,
  clearSessionCookie,
  clientKey,
  isAuthenticated,
  isRateLimited,
  originAllowed,
  recordFailure,
  sessionCookie,
  setAdminPassword,
} from "./auth";
import { config } from "./config";
import { mimeFor } from "./mime";
import { TEMPLATES, templateById } from "./sites/templates";
import { PALETTES } from "./sites/theme";
import {
  pageTitle,
  pathProxyTarget,
  pathProxyUrl,
  rewriteCss,
  rewriteHtml,
  rewriteScript,
  unwrapTarget,
} from "./tor/rewrite";
import { cacheGet, cachePut } from "./tor/cache";
import { torFetch } from "./tor/fetch";
import { tor } from "./tor/manager";
import { escapeHtml, fail, formatBytes, json, normalizeUrl, now } from "./util";

const MAX_ASSET_BYTES = 4 * 1024 * 1024;

type Ctx = {
  req: Request;
  url: URL;
  params: Record<string, string>;
};

type Handler = (ctx: Ctx) => Promise<Response> | Response;
type Route = { method: string; parts: string[]; handler: Handler };

const routes: Route[] = [];

function route(method: string, pattern: string, handler: Handler): void {
  routes.push({ method, parts: pattern.split("/").filter(Boolean), handler });
}

function match(parts: string[], pathname: string): Record<string, string> | null {
  const actual = pathname.split("/").filter(Boolean);
  if (actual.length !== parts.length) return null;
  const params: Record<string, string> = {};
  for (let index = 0; index < parts.length; index++) {
    const expected = parts[index]!;
    const value = actual[index]!;
    if (expected.startsWith(":")) params[expected.slice(1)] = decodeURIComponent(value);
    else if (expected !== value) return null;
  }
  return params;
}

async function readBody<T extends Record<string, unknown>>(req: Request): Promise<T> {
  try {
    const value = await req.json();
    return (typeof value === "object" && value !== null ? value : {}) as T;
  } catch {
    return {} as T;
  }
}

const str = (value: unknown, max = 2000): string | undefined =>
  typeof value === "string" ? value.slice(0, max) : undefined;
const bool = (value: unknown): boolean | undefined => (typeof value === "boolean" ? value : undefined);
const num = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : undefined);

function siteDetail(id: string) {
  const site = getSite(id);
  if (!site) return null;
  return {
    site,
    pages: listPages(id),
    assets: listAssets(id),
    visits: visitSummary(id),
    previewPath: `/preview/${id}/`,
  };
}

/* ------------------------------- auth ---------------------------------- */

route("POST", "/api/auth/login", async ({ req }) => {
  const key = clientKey(req);
  if (isRateLimited(key)) return fail(429, "Too many attempts. Wait 10 minutes and try again.");
  const body = await readBody<{ password?: string }>(req);
  const password = str(body.password, 400) ?? "";
  if (!password || !checkPassword(password)) {
    recordFailure(key);
    logActivity("auth.failure", `Failed sign-in from ${key}`);
    return fail(401, "That password is not correct");
  }
  clearFailures(key);
  logActivity("auth.login", `Signed in from ${key}`);
  return json({ ok: true }, { headers: { "set-cookie": sessionCookie(req) } });
});

route("POST", "/api/auth/logout", async ({ req }) => {
  logActivity("auth.logout", "Signed out");
  return json({ ok: true }, { headers: { "set-cookie": clearSessionCookie(req) } });
});

route("GET", "/api/auth/me", ({ req }) => {
  return json({
    authenticated: isAuthenticated(req),
    version: config.version,
    mock: config.mock,
    passwordFromEnv: Boolean(config.adminPassword),
  });
});

route("POST", "/api/auth/password", async ({ req }) => {
  const body = await readBody<{ current?: string; next?: string }>(req);
  const current = str(body.current, 400) ?? "";
  const next = str(body.next, 400) ?? "";
  if (!checkPassword(current)) return fail(403, "The current password is not correct");
  if (next.length < 10) return fail(400, "Use at least 10 characters");
  setAdminPassword(next);
  logActivity("auth.password", "Admin password changed");
  return json({ ok: true }, { headers: { "set-cookie": sessionCookie(req) } });
});

/* ------------------------------- status -------------------------------- */

route("GET", "/api/status", async () => {
  const sites = listSites();
  return json({
    version: config.version,
    mock: config.mock,
    tor: tor.state,
    onionTargetPort: config.onionTargetPort,
    counts: {
      sites: sites.length,
      live: sites.filter((site) => site.status === "live").length,
      paused: sites.filter((site) => site.status === "paused").length,
      pages: sites.reduce((total, site) => total + listPages(site.id).length, 0),
    },
    themes: Object.values(PALETTES).map((palette) => ({ id: palette.id, label: palette.label })),
    templates: TEMPLATES.map((template) => ({
      id: template.id,
      label: template.label,
      summary: template.summary,
      accent: template.accent,
      theme: template.theme,
    })),
    serverTime: now(),
  });
});

route("POST", "/api/tor/refresh", async () => {
  await tor.refresh();
  return json({ tor: tor.state });
});

route("POST", "/api/tor/newnym", async () => {
  try {
    await tor.newIdentity();
    return json({ ok: true });
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : String(error));
  }
});

/* -------------------------------- sites -------------------------------- */

route("GET", "/api/sites", () => {
  const sites = listSites().map((site) => ({
    ...site,
    pageCount: listPages(site.id).length,
    visits: visitSummary(site.id).total,
    last24h: visitSummary(site.id).last24h,
  }));
  return json({ sites });
});

route("POST", "/api/sites", async ({ req }) => {
  const body = await readBody<{ name?: string; description?: string; template?: string }>(req);
  const name = (str(body.name, 80) ?? "").trim();
  if (!name) return fail(400, "Give the site a name");
  const template = templateById(str(body.template) ?? "landing");
  const site = createSite({
    name,
    description: str(body.description, 400),
    template: template.id,
    theme: template.theme,
    accent: template.accent,
  });
  for (const page of template.pages(name)) {
    createPage(site.id, {
      path: page.path,
      title: page.title,
      body: page.body,
      show_in_nav: page.show_in_nav !== false,
      published: true,
    });
    if (page.nav_order !== undefined) {
      const created = getPageByPath(site.id, normalisePath(page.path));
      if (created) updatePage(created.id, { nav_order: page.nav_order });
    }
  }
  logActivity("site.create", `${site.name} (${template.label})`);
  return json({ site: siteDetail(site.id) }, { status: 201 });
});

route("GET", "/api/sites/:id", ({ params }) => {
  const detail = siteDetail(params.id!);
  if (!detail) return fail(404, "Site not found");
  return json(detail);
});

route("PATCH", "/api/sites/:id", async ({ req, params }) => {
  const site = getSite(params.id!);
  if (!site) return fail(404, "Site not found");
  const body = await readBody(req);

  const patch: Record<string, unknown> = {};
  const name = str(body.name, 80);
  if (name !== undefined) {
    if (!name.trim()) return fail(400, "The name cannot be empty");
    patch.name = name.trim();
  }
  const description = str(body.description, 400);
  if (description !== undefined) patch.description = description;
  const footerNote = str(body.footer_note, 200);
  if (footerNote !== undefined) patch.footer_note = footerNote;
  const theme = str(body.theme, 40);
  if (theme !== undefined && PALETTES[theme]) patch.theme = theme;
  const accent = str(body.accent, 20);
  if (accent !== undefined && /^#[0-9a-f]{3,8}$/i.test(accent)) patch.accent = accent.toLowerCase();

  const updated = updateSite(site.id, patch) ?? site;
  const status = str(body.status, 20);
  if (status === "live" && site.status !== "live") {
    try {
      await tor.createService(updated);
    } catch (error) {
      return fail(503, error instanceof Error ? error.message : String(error));
    }
  } else if (status === "paused" && site.status === "live") {
    await tor.removeService(updated, true);
  }

  return json(siteDetail(site.id)!);
});

route("DELETE", "/api/sites/:id", async ({ params }) => {
  const site = getSite(params.id!);
  if (!site) return fail(404, "Site not found");
  if (site.onion_service_id) {
    try {
      await tor.removeService(site, false);
    } catch {
      // The site row is removed either way.
    }
  }
  deleteSite(site.id);
  logActivity("site.delete", site.name);
  return json({ ok: true });
});

route("POST", "/api/sites/:id/onion", async ({ params }) => {
  const site = getSite(params.id!);
  if (!site) return fail(404, "Site not found");
  try {
    const updated = await tor.createService(site);
    return json(siteDetail(updated.id)!);
  } catch (error) {
    return fail(503, error instanceof Error ? error.message : String(error));
  }
});

route("DELETE", "/api/sites/:id/onion", async ({ params }) => {
  const site = getSite(params.id!);
  if (!site) return fail(404, "Site not found");
  const updated = await tor.removeService(site, false);
  return json(siteDetail(updated.id)!);
});

route("POST", "/api/sites/:id/onion/check", async ({ params }) => {
  const site = getSite(params.id!);
  if (!site) return fail(404, "Site not found");
  if (!site.onion_address) return fail(400, "This site has no onion address yet");
  await tor.checkSite(site);
  return json(siteDetail(site.id)!);
});

route("GET", "/api/sites/:id/qr", async ({ params, url }) => {
  const site = getSite(params.id!);
  if (!site?.onion_address) return fail(404, "This site has no onion address yet");
  const size = Math.min(Math.max(Number(url.searchParams.get("size") ?? 220), 120), 600);
  const svg = await QRCode.toString(`http://${site.onion_address}/`, {
    type: "svg",
    margin: 1,
    width: size,
    color: { dark: "#0b0b12", light: "#ffffff" },
  });
  return new Response(svg, {
    headers: { "content-type": "image/svg+xml", "cache-control": "no-store" },
  });
});

route("GET", "/api/sites/:id/visits", ({ params }) => {
  return json(visitSummary(params.id!));
});

/* -------------------------------- pages -------------------------------- */

route("GET", "/api/sites/:id/pages", ({ params }) => {
  return json({ pages: listPages(params.id!) });
});

route("POST", "/api/sites/:id/pages", async ({ req, params }) => {
  const site = getSite(params.id!);
  if (!site) return fail(404, "Site not found");
  const body = await readBody(req);
  const path = normalisePath(str(body.path) ?? "/new-page");
  if (getPageByPath(site.id, path)) return fail(409, `A page already uses ${path}`);
  const page = createPage(site.id, {
    path,
    title: (str(body.title, 120) ?? "New page").trim(),
    body: str(body.body, 100_000) ?? "",
    format: str(body.format) ?? "markdown",
    published: bool(body.published) ?? true,
    show_in_nav: bool(body.show_in_nav) ?? true,
  });
  logActivity("page.create", `${site.name} ${path}`);
  return json({ page, pages: listPages(site.id) }, { status: 201 });
});

route("PATCH", "/api/pages/:id", async ({ req, params }) => {
  const page = getPage(params.id!);
  if (!page) return fail(404, "Page not found");
  const body = await readBody(req);
  const patch: Record<string, unknown> = {};
  const title = str(body.title, 120);
  if (title !== undefined) {
    if (!title.trim()) return fail(400, "The page needs a title");
    patch.title = title.trim();
  }
  const path = str(body.path, 200);
  if (path !== undefined) {
    const next = normalisePath(path);
    const existing = getPageByPath(page.site_id, next);
    if (existing && existing.id !== page.id) return fail(409, `A page already uses ${next}`);
    patch.path = next;
  }
  const bodyText = str(body.body, 200_000);
  if (bodyText !== undefined) patch.body = bodyText;
  const format = str(body.format, 20);
  if (format !== undefined) patch.format = format;
  const published = bool(body.published);
  if (published !== undefined) patch.published = published;
  const showInNav = bool(body.show_in_nav);
  if (showInNav !== undefined) patch.show_in_nav = showInNav;
  const order = num(body.nav_order);
  if (order !== undefined) patch.nav_order = order;

  const updated = updatePage(page.id, patch);
  return json({ page: updated, pages: listPages(page.site_id) });
});

route("DELETE", "/api/pages/:id", ({ params }) => {
  const page = getPage(params.id!);
  if (!page) return fail(404, "Page not found");
  deletePage(page.id);
  logActivity("page.delete", page.title);
  return json({ ok: true });
});

/* -------------------------------- assets ------------------------------- */

route("GET", "/api/sites/:id/assets", ({ params }) => {
  return json({ assets: listAssets(params.id!) });
});

route("POST", "/api/sites/:id/assets", async ({ req, params }) => {
  const site = getSite(params.id!);
  if (!site) return fail(404, "Site not found");
  const form = await req.formData().catch(() => null);
  if (!form) return fail(400, "Send a file as multipart form data");
  const uploaded: unknown[] = [];
  for (const value of form.values()) {
    if (typeof value === "string") continue;
    const file = value as File;
    if (file.size === 0) return fail(400, `${file.name} is empty`);
    if (file.size > MAX_ASSET_BYTES) return fail(413, `${file.name} is larger than ${formatBytes(MAX_ASSET_BYTES)}`);
    const name = (file.name.split(/[/\\]/).pop() ?? "file").replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80);
    if (!/^[a-zA-Z0-9._-]+$/.test(name)) return fail(400, "That file name is not allowed");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = /^(?:image|font|audio|video)\//.test(file.type) ? file.type : mimeFor(name);
    uploaded.push(createAsset(site.id, name, mime, bytes));
  }
  if (uploaded.length === 0) return fail(400, "No file found in the request");
  logActivity("asset.upload", `${site.name}: ${uploaded.length} file(s)`);
  return json({ assets: listAssets(site.id) }, { status: 201 });
});

route("DELETE", "/api/sites/:id/assets/:assetId", ({ params }) => {
  const asset = getAsset(params.assetId!);
  if (!asset || asset.site_id !== params.id) return fail(404, "File not found");
  deleteAsset(asset.id);
  logActivity("asset.delete", asset.name);
  return json({ ok: true });
});

/* ------------------------------- browsing ------------------------------ */

route("GET", "/api/bookmarks", () => json({ bookmarks: listBookmarks() }));

route("POST", "/api/bookmarks", async ({ req }) => {
  const body = await readBody<{ url?: string; title?: string }>(req);
  const url = normalizeUrl(str(body.url) ?? "");
  addBookmark(url, (str(body.title, 200) ?? url).trim() || url);
  logActivity("browse.bookmark", url);
  return json({ bookmarks: listBookmarks() }, { status: 201 });
});

route("DELETE", "/api/bookmarks/:id", ({ params }) => {
  deleteBookmark(params.id!);
  return json({ bookmarks: listBookmarks() });
});

route("GET", "/api/history", () => json({ history: listHistory() }));

route("POST", "/api/history", async ({ req }) => {
  const body = await readBody<{ url?: string; title?: string }>(req);
  const url = normalizeUrl(str(body.url) ?? "");
  addHistory(url, str(body.title, 200) ?? "");
  return json({ ok: true });
});

route("DELETE", "/api/history", () => {
  clearHistory();
  logActivity("browse.history.clear", "Browsing history cleared");
  return json({ ok: true });
});

route("GET", "/api/activity", () => json({ activity: listActivity() }));

route("GET", "/api/assets/:id", ({ params }) => {
  const asset = getAsset(params.id!);
  if (!asset) return fail(404, "File not found");
  return new Response(new Blob([asset.data as BlobPart]), {
    headers: { "content-type": asset.mime, "cache-control": "public, max-age=300" },
  });
});

/* -------------------------------- proxy -------------------------------- */

export async function handleProxy(req: Request, url: URL): Promise<Response> {
  const pathTarget = url.pathname.startsWith("/p/") ? pathProxyTarget(url) : null;
  let target: string;
  let safe: boolean;
  try {
    if (pathTarget) {
      target = normalizeUrl(unwrapTarget(pathTarget.target));
      safe = pathTarget.safe;
    } else {
      target = normalizeUrl(unwrapTarget(url.searchParams.get("u") ?? ""));
      safe = url.searchParams.get("safe") !== "0";
    }
  } catch (error) {
    return fail(400, error instanceof Error ? error.message : "That address is not allowed");
  }

  const method = req.method === "POST" ? "POST" : "GET";

  // Fields from a submitted GET form belong to the target page, not to the proxy.
  const extra = [...url.searchParams].filter(([key]) => key !== "u" && key !== "safe");
  if (!pathTarget && method === "GET" && extra.length) {
    const next = new URL(target);
    for (const [key, value] of extra) next.searchParams.append(key, value);
    target = next.toString();
  }

  const dest = (req.headers.get("sec-fetch-dest") ?? "").toLowerCase();
  const cacheKey = method === "GET" ? `${safe ? "1" : "0"}|${target}` : null;
  if (cacheKey) {
    const cached = cacheGet(cacheKey);
    if (cached) {
      return new Response(cached.body.buffer as ArrayBuffer, {
        status: cached.status,
        headers: {
          "content-type": cached.contentType,
          "cache-control": "no-store",
          "referrer-policy": "no-referrer",
          "x-content-type-options": "nosniff",
          "content-security-policy": contentSecurityPolicy(safe),
        },
      });
    }
  }
  const canStore = (cacheKey: string | null, response: Response): cacheKey is string =>
    Boolean(cacheKey) && response.status === 200 && !response.headers.has("set-cookie");

  const headers = new Headers();
  headers.set("accept", req.headers.get("accept") ?? "text/html,application/xhtml+xml,*/*;q=0.8");
  headers.set("accept-language", "en-US,en;q=0.9");
  headers.set("user-agent", "Mozilla/5.0 (Windows NT 10.0; rv:128.0) Gecko/20100101 Firefox/128.0");
  headers.set("referer", "");
  const contentType = req.headers.get("content-type");
  if (contentType && method === "POST") headers.set("content-type", contentType);
  headers.delete("cookie");

  const body = method === "POST" ? await req.arrayBuffer() : undefined;

  let response: Response;
  try {
    response = await torFetch(target, { method, headers, body, timeoutMs: 50_000 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(errorPage(target, message), {
      status: 502,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location) return new Response("", { status: response.status });
    let next: string;
    try {
      next = new URL(location, target).toString();
    } catch {
      return fail(502, "The site sent an invalid redirect");
    }
    // Keep the redirect relative. Behind the TLS proxy req.url is http, and an
    // absolute http Location is blocked as mixed content inside the https page.
    return new Response(null, {
      status: 302,
      headers: {
        location: pathTarget
          ? pathProxyUrl(next, safe)
          : `/proxy?u=${encodeURIComponent(next)}${safe ? "" : "&safe=0"}`,
      },
    });
  }

  const responseType = (response.headers.get("content-type") ?? "application/octet-stream").toLowerCase();
  const length = Number(response.headers.get("content-length") ?? "0");
  if (length > config.maxProxyBytes) {
    return fail(413, `That file is too large to open in the browser panel (limit ${formatBytes(config.maxProxyBytes)})`);
  }

  const extraHeaders: Record<string, string> = {
    "cache-control": "no-store",
    "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
    "content-security-policy": contentSecurityPolicy(safe),
  };

  if (responseType.includes("text/html") || responseType.includes("application/xhtml")) {
    const raw = await response.text();
    if (raw.length > config.maxProxyBytes) return fail(413, "That page is too large to open");
    const html = rewriteHtml(raw, target, { safe });
    const title = pageTitle(raw) || target;
    addHistory(target, title);
    // A page script often pulls HTML templates (dest "empty"). Cache those,
    // but never a page or frame load: it can be different for every visitor.
    if (dest === "empty" && canStore(cacheKey, response)) {
      cachePut(cacheKey, {
        body: new TextEncoder().encode(html),
        contentType: "text/html; charset=utf-8",
        status: response.status,
        expires: Date.now() + 10 * 60 * 1000,
      });
    }
    return new Response(html, { status: response.status, headers: { ...extraHeaders, "content-type": "text/html; charset=utf-8" } });
  }

  if (responseType.includes("text/css")) {
    const css = await response.text();
    const rewritten = rewriteCss(css, target, safe);
    if (canStore(cacheKey, response)) {
      cachePut(cacheKey, {
        body: new TextEncoder().encode(rewritten),
        contentType: "text/css; charset=utf-8",
        status: response.status,
        expires: Date.now() + 10 * 60 * 1000,
      });
    }
    return new Response(rewritten, {
      status: response.status,
      headers: { ...extraHeaders, "content-type": "text/css; charset=utf-8" },
    });
  }

  if (/javascript|ecmascript/.test(responseType)) {
    const source = await response.text();
    if (source.length > config.maxProxyBytes) return fail(413, "That script is too large to open");
    const rewritten = rewriteScript(source, target, safe);
    if (canStore(cacheKey, response)) {
      cachePut(cacheKey, {
        body: new TextEncoder().encode(rewritten),
        contentType: response.headers.get("content-type") ?? "text/javascript; charset=utf-8",
        status: response.status,
        expires: Date.now() + 10 * 60 * 1000,
      });
    }
    return new Response(rewritten, {
      status: response.status,
      headers: {
        ...extraHeaders,
        "content-type": response.headers.get("content-type") ?? "text/javascript; charset=utf-8",
      },
    });
  }

  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > config.maxProxyBytes) return fail(413, "That file is too large to open");
  if (/^(image|font)\/|^application\/(x-)?font|vnd\.ms-fontobject/.test(responseType) && canStore(cacheKey, response)) {
    cachePut(cacheKey, {
      body: new Uint8Array(buffer),
      contentType: response.headers.get("content-type") ?? "application/octet-stream",
      status: response.status,
      expires: Date.now() + 10 * 60 * 1000,
    });
  }
  return new Response(buffer, {
    status: response.status,
    headers: { ...extraHeaders, "content-type": response.headers.get("content-type") ?? "application/octet-stream" },
  });
}

function contentSecurityPolicy(safe: boolean): string {
  const base =
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; media-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'";
  return safe ? `${base}; script-src 'none'; frame-src 'none'` : `${base}; script-src 'self' 'unsafe-inline' 'unsafe-eval'`;
}

function errorPage(target: string, message: string): string {
  const host = (() => {
    try {
      return new URL(target).host;
    } catch {
      return target;
    }
  })();
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cannot open ${escapeHtml(
    host,
  )}</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b12;color:#eaeaf4;font-family:ui-sans-serif,system-ui,sans-serif;padding:32px}
.card{max-width:520px;border:1px solid #26263a;background:#13131d;border-radius:16px;padding:28px}
.tag{font:600 11px/1 ui-monospace,monospace;letter-spacing:.16em;text-transform:uppercase;color:#f87171}
h1{font-size:1.35rem;margin:12px 0 10px;letter-spacing:-.01em}
p{color:#a0a0b8;font-size:14px;line-height:1.6;margin:0 0 10px}
code{font-family:ui-monospace,monospace;font-size:12px;background:#1b1b28;padding:2px 6px;border-radius:5px;color:#c4b5fd}
a{color:#c4b5fd;font-size:13px}
</style></head><body><div class="card"><div class="tag">Tor request failed</div><h1>${escapeHtml(
    host,
  )} did not load</h1><p>${escapeHtml(message)}</p><p>The address may be down, or the circuit may have failed. Try again, or get a new identity.</p><a href="/">Back to the start page</a></div></body></html>`;
}

/* ------------------------------- dispatch ------------------------------ */

export async function handleApi(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const pathname = url.pathname;

  if (pathname === "/api/health") return json({ ok: true, tor: tor.state.connected, mock: config.mock });

  const authed = isAuthenticated(req);
  const publicRoute =
    (req.method === "POST" && pathname === "/api/auth/login") ||
    (req.method === "GET" && pathname === "/api/auth/me");

  if (!authed && !publicRoute) return fail(401, "Sign in to continue");

  if (!["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    return fail(405, "Method not allowed");
  }
  if (!["GET", "HEAD"].includes(req.method) && !originAllowed(req)) {
    return fail(403, "That request came from another origin");
  }

  if (pathname === "/proxy" || pathname.startsWith("/p/")) {
    if (!authed) return fail(401, "Sign in to browse");
    try {
      return await handleProxy(req, url);
    } catch (error) {
      return fail(500, error instanceof Error ? error.message : "Proxy failed");
    }
  }

  for (const candidate of routes) {
    if (candidate.method !== req.method) continue;
    const params = match(candidate.parts, pathname);
    if (!params) continue;
    try {
      return await candidate.handler({ req, url, params });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[api] ${req.method} ${pathname}: ${message}`);
      return fail(500, message);
    }
  }

  return fail(404, `No API route for ${req.method} ${pathname}`);
}


import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { config } from "./config";
import { now, slugify, uid } from "./util";

mkdirSync(config.dataDir, { recursive: true });

export const db = new Database(join(config.dataDir, "onion.sqlite"), { create: true });
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");
db.exec("PRAGMA busy_timeout = 5000");

db.exec(`
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sites (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  template TEXT NOT NULL DEFAULT 'landing',
  theme TEXT NOT NULL DEFAULT 'ink',
  accent TEXT NOT NULL DEFAULT '#a78bfa',
  footer_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  onion_address TEXT,
  onion_service_id TEXT,
  onion_key TEXT,
  onion_created_at TEXT,
  last_check_at TEXT,
  last_check_ok INTEGER,
  last_check_ms INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  title TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'markdown',
  body TEXT NOT NULL DEFAULT '',
  published INTEGER NOT NULL DEFAULT 1,
  show_in_nav INTEGER NOT NULL DEFAULT 1,
  nav_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (site_id, path)
);

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  data BLOB NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (site_id, name)
);

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  site_id TEXT NOT NULL,
  path TEXT NOT NULL,
  status INTEGER NOT NULL,
  ts TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_visits_site_ts ON visits (site_id, ts);

CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  ts TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  kind TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_activity_ts ON activity (ts);
`);

export type SiteStatus = "draft" | "live" | "paused";

export type Site = {
  id: string;
  slug: string;
  name: string;
  description: string;
  template: string;
  theme: string;
  accent: string;
  footer_note: string;
  status: SiteStatus;
  onion_address: string | null;
  onion_service_id: string | null;
  onion_key: string | null;
  onion_created_at: string | null;
  last_check_at: string | null;
  last_check_ok: number | null;
  last_check_ms: number | null;
  created_at: string;
  updated_at: string;
};

export type Page = {
  id: string;
  site_id: string;
  path: string;
  title: string;
  format: "markdown" | "html";
  body: string;
  published: number;
  show_in_nav: number;
  nav_order: number;
  created_at: string;
  updated_at: string;
};

export type Asset = {
  id: string;
  site_id: string;
  name: string;
  mime: string;
  size: number;
  created_at: string;
};

export type Visit = { site_id: string; path: string; status: number; ts: string };

/* ------------------------------- settings ------------------------------- */

export function getSetting(key: string): string | null {
  const row = db.query("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | null;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  db.query("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(
    key,
    value,
  );
}

/* --------------------------------- sites -------------------------------- */

export function listSites(): Site[] {
  return db.query("SELECT * FROM sites ORDER BY created_at DESC").all() as Site[];
}

export function getSite(id: string): Site | null {
  return (db.query("SELECT * FROM sites WHERE id = ?").get(id) as Site | null) ?? null;
}

export function getSiteBySlug(slug: string): Site | null {
  return (db.query("SELECT * FROM sites WHERE slug = ?").get(slug) as Site | null) ?? null;
}

export function getSiteByOnion(address: string): Site | null {
  return (db.query("SELECT * FROM sites WHERE onion_address = ?").get(address) as Site | null) ?? null;
}

export function createSite(input: {
  name: string;
  description?: string;
  template?: string;
  theme?: string;
  accent?: string;
}): Site {
  const id = uid();
  const base = slugify(input.name);
  let slug = base;
  let suffix = 2;
  while (getSiteBySlug(slug)) slug = `${base}-${suffix++}`;
  const stamp = now();
  db.query(
    `INSERT INTO sites (id, slug, name, description, template, theme, accent, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`,
  ).run(
    id,
    slug,
    input.name.trim(),
    input.description?.trim() ?? "",
    input.template ?? "landing",
    input.theme ?? "ink",
    input.accent ?? "#a78bfa",
    stamp,
    stamp,
  );
  return getSite(id)!;
}

const SITE_FIELDS = new Set([
  "name",
  "description",
  "theme",
  "accent",
  "footer_note",
  "status",
  "onion_address",
  "onion_service_id",
  "onion_key",
  "onion_created_at",
  "last_check_at",
  "last_check_ok",
  "last_check_ms",
]);

export function updateSite(id: string, patch: Record<string, unknown>): Site | null {
  const keys = Object.keys(patch).filter((key) => SITE_FIELDS.has(key));
  if (keys.length > 0) {
    const sql = `UPDATE sites SET ${keys.map((key) => `${key} = ?`).join(", ")}, updated_at = ? WHERE id = ?`;
    db.query(sql).run(...keys.map((key) => patch[key] as string | number | null), now(), id);
  }
  return getSite(id);
}

export function deleteSite(id: string): void {
  db.query("DELETE FROM sites WHERE id = ?").run(id);
}

/* --------------------------------- pages -------------------------------- */

export function listPages(siteId: string): Page[] {
  return db
    .query("SELECT * FROM pages WHERE site_id = ? ORDER BY nav_order ASC, created_at ASC")
    .all(siteId) as Page[];
}

export function getPage(id: string): Page | null {
  return (db.query("SELECT * FROM pages WHERE id = ?").get(id) as Page | null) ?? null;
}

export function getPageByPath(siteId: string, path: string): Page | null {
  return (
    (db.query("SELECT * FROM pages WHERE site_id = ? AND path = ?").get(siteId, path) as Page | null) ?? null
  );
}

export function createPage(
  siteId: string,
  input: { path: string; title: string; body?: string; format?: string; published?: boolean; show_in_nav?: boolean },
): Page {
  const id = uid();
  const stamp = now();
  const order = (db.query("SELECT COALESCE(MAX(nav_order), 0) AS max FROM pages WHERE site_id = ?").get(siteId) as {
    max: number;
  }).max;
  db.query(
    `INSERT INTO pages (id, site_id, path, title, format, body, published, show_in_nav, nav_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    siteId,
    normalisePath(input.path),
    input.title.trim() || "Untitled",
    input.format === "html" ? "html" : "markdown",
    input.body ?? "",
    input.published === false ? 0 : 1,
    input.show_in_nav === false ? 0 : 1,
    order + 10,
    stamp,
    stamp,
  );
  return getPage(id)!;
}

const PAGE_FIELDS = new Set(["path", "title", "format", "body", "published", "show_in_nav", "nav_order"]);

export function updatePage(id: string, patch: Record<string, unknown>): Page | null {
  const next = { ...patch };
  if (typeof next.path === "string") next.path = normalisePath(next.path);
  if (typeof next.format === "string") next.format = next.format === "html" ? "html" : "markdown";
  for (const key of ["published", "show_in_nav"]) {
    if (key in next) next[key] = next[key] ? 1 : 0;
  }
  const keys = Object.keys(next).filter((key) => PAGE_FIELDS.has(key));
  if (keys.length > 0) {
    const sql = `UPDATE pages SET ${keys.map((key) => `${key} = ?`).join(", ")}, updated_at = ? WHERE id = ?`;
    db.query(sql).run(...keys.map((key) => next[key] as string | number), now(), id);
  }
  return getPage(id);
}

export function deletePage(id: string): void {
  db.query("DELETE FROM pages WHERE id = ?").run(id);
}

export function normalisePath(path: string): string {
  let value = (path ?? "").trim();
  if (!value.startsWith("/")) value = `/${value}`;
  value = value.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  if (!value) return "/";
  return value.slice(0, 180);
}

/* -------------------------------- assets -------------------------------- */

export function listAssets(siteId: string): Asset[] {
  return db
    .query("SELECT id, site_id, name, mime, size, created_at FROM assets WHERE site_id = ? ORDER BY created_at DESC")
    .all(siteId) as Asset[];
}

export function getAssetByName(siteId: string, name: string): (Asset & { data: Uint8Array }) | null {
  return (
    (db.query("SELECT * FROM assets WHERE site_id = ? AND name = ?").get(siteId, name) as
      | (Asset & { data: Uint8Array })
      | null) ?? null
  );
}

export function getAsset(id: string): (Asset & { data: Uint8Array }) | null {
  return (db.query("SELECT * FROM assets WHERE id = ?").get(id) as (Asset & { data: Uint8Array }) | null) ?? null;
}

export function createAsset(siteId: string, name: string, mime: string, bytes: Uint8Array): Asset {
  const id = uid();
  db.query(
    `INSERT INTO assets (id, site_id, name, mime, size, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(site_id, name) DO UPDATE SET mime = excluded.mime, size = excluded.size, data = excluded.data`,
  ).run(id, siteId, name, mime, bytes.byteLength, bytes, now());
  const row = db
    .query("SELECT id, site_id, name, mime, size, created_at FROM assets WHERE site_id = ? AND name = ?")
    .get(siteId, name) as Asset;
  return row;
}

export function deleteAsset(id: string): void {
  db.query("DELETE FROM assets WHERE id = ?").run(id);
}

/* -------------------------------- visits -------------------------------- */

export function recordVisit(siteId: string, path: string, status: number): void {
  db.query("INSERT INTO visits (site_id, path, status, ts) VALUES (?, ?, ?, ?)").run(siteId, path, status, now());
}

export function visitSummary(siteId: string): {
  total: number;
  last24h: number;
  topPages: { path: string; count: number }[];
  days: { day: string; count: number }[];
} {
  const total = (db.query("SELECT COUNT(*) AS n FROM visits WHERE site_id = ?").get(siteId) as { n: number }).n;
  const cutoff = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const last24h = (
    db.query("SELECT COUNT(*) AS n FROM visits WHERE site_id = ? AND ts >= ?").get(siteId, cutoff) as { n: number }
  ).n;
  const topPages = db
    .query(
      "SELECT path, COUNT(*) AS count FROM visits WHERE site_id = ? GROUP BY path ORDER BY count DESC LIMIT 6",
    )
    .all(siteId) as { path: string; count: number }[];
  const days: { day: string; count: number }[] = [];
  for (let offset = 13; offset >= 0; offset--) {
    const date = new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
    const row = db
      .query("SELECT COUNT(*) AS n FROM visits WHERE site_id = ? AND substr(ts, 1, 10) = ?")
      .get(siteId, date) as { n: number };
    days.push({ day: date, count: row.n });
  }
  return { total, last24h, topPages, days };
}

/* ---------------------------- browse history ---------------------------- */

export function addHistory(url: string, title: string): void {
  db.query("INSERT INTO history (url, title, ts) VALUES (?, ?, ?)").run(url, title.slice(0, 300), now());
  db.exec("DELETE FROM history WHERE id NOT IN (SELECT id FROM history ORDER BY id DESC LIMIT 500)");
}

export function listHistory(limit = 60): { id: number; url: string; title: string; ts: string }[] {
  return db
    .query("SELECT id, url, title, ts FROM history ORDER BY id DESC LIMIT ?")
    .all(limit) as { id: number; url: string; title: string; ts: string }[];
}

export function clearHistory(): void {
  db.exec("DELETE FROM history");
}

export function listBookmarks(): { id: string; url: string; title: string; created_at: string }[] {
  return db
    .query("SELECT id, url, title, created_at FROM bookmarks ORDER BY created_at DESC")
    .all() as { id: string; url: string; title: string; created_at: string }[];
}

export function addBookmark(url: string, title: string): void {
  db.query(
    "INSERT INTO bookmarks (id, url, title, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(url) DO UPDATE SET title = excluded.title",
  ).run(uid(), url, title.slice(0, 300), now());
}

export function deleteBookmark(id: string): void {
  db.query("DELETE FROM bookmarks WHERE id = ?").run(id);
}

/* ------------------------------- activity ------------------------------- */

export function logActivity(kind: string, detail = ""): void {
  db.query("INSERT INTO activity (ts, kind, detail) VALUES (?, ?, ?)").run(now(), kind, detail.slice(0, 500));
  db.exec("DELETE FROM activity WHERE id NOT IN (SELECT id FROM activity ORDER BY id DESC LIMIT 1000)");
}

export function listActivity(limit = 80): { id: number; ts: string; kind: string; detail: string }[] {
  return db
    .query("SELECT id, ts, kind, detail FROM activity ORDER BY id DESC LIMIT ?")
    .all(limit) as { id: number; ts: string; kind: string; detail: string }[];
}

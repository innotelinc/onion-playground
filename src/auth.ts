import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { config, isSecureRequest } from "./config";
import { getSetting, setSetting } from "./db";
import { parseCookies } from "./util";

const SESSION_COOKIE = "op_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

let secretCache: string | null = null;

function sessionSecret(): string {
  if (secretCache) return secretCache;
  let stored = getSetting("session_secret");
  if (!stored) {
    stored = randomBytes(32).toString("hex");
    setSetting("session_secret", stored);
  }
  secretCache = stored;
  return stored;
}

function epoch(): string {
  let value = getSetting("session_epoch");
  if (!value) {
    value = randomBytes(8).toString("hex");
    setSetting("session_epoch", value);
  }
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

export function signSession(): string {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + SESSION_TTL_MS, epoch: epoch() }),
    "utf8",
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySession(token: string | undefined | null): boolean {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = sign(payload);
  if (expected.length !== signature.length) return false;
  try {
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return false;
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number; epoch?: string };
    return typeof parsed.exp === "number" && parsed.exp > Date.now() && parsed.epoch === epoch();
  } catch {
    return false;
  }
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyHash(password: string, stored: string): boolean {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function checkPassword(password: string): boolean {
  const stored = getSetting("password_hash");
  if (stored) return verifyHash(password, stored);
  if (!config.adminPassword) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(config.adminPassword);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function setAdminPassword(password: string): void {
  setSetting("password_hash", hashPassword(password));
  setSetting("session_epoch", randomBytes(8).toString("hex"));
}

/** Create a random admin password on first boot so the app is never open. */
export function ensureAdminPassword(): { generated: boolean; password?: string } {
  if (getSetting("password_hash") || config.adminPassword) return { generated: false };
  const password = randomBytes(12).toString("base64url");
  setSetting("password_hash", hashPassword(password));
  try {
    writeFileSync(join(config.dataDir, "admin-password.txt"), `${password}\n`, { mode: 0o600 });
  } catch {
    // The password is still logged by the server.
  }
  return { generated: true, password };
}

export function sessionCookie(req: Request): string {
  const secure = isSecureRequest(req) ? "; Secure" : "";
  return `${SESSION_COOKIE}=${signSession()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(
    SESSION_TTL_MS / 1000,
  )}${secure}`;
}

export function clearSessionCookie(req: Request): string {
  const secure = isSecureRequest(req) ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function isAuthenticated(req: Request): boolean {
  const cookies = parseCookies(req.headers.get("cookie"));
  return verifySession(cookies[SESSION_COOKIE]);
}

/* ------------------------------ rate limit ------------------------------ */

const attempts = new Map<string, { count: number; reset: number }>();

export function clientKey(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "local"
  );
}

export function isRateLimited(key: string): boolean {
  const row = attempts.get(key);
  if (!row) return false;
  if (row.reset < Date.now()) {
    attempts.delete(key);
    return false;
  }
  return row.count >= 10;
}

export function recordFailure(key: string): void {
  const row = attempts.get(key);
  if (!row || row.reset < Date.now()) {
    attempts.set(key, { count: 1, reset: Date.now() + 10 * 60 * 1000 });
    return;
  }
  row.count += 1;
}

export function clearFailures(key: string): void {
  attempts.delete(key);
}

/** Block cross-site state changes even if a cookie leaks into another origin. */
export function originAllowed(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(",")[0]!.trim();
    return originHost === host;
  } catch {
    return false;
  }
}

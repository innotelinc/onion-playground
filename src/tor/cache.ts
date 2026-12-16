/**
 * A small in-memory cache for static files fetched through the proxy (scripts,
 * styles, images, fonts and script templates). Tor is slow, so a second load
 * of the same file should not go over the network again.
 */

export type CachedFile = {
  body: Uint8Array;
  contentType: string;
  status: number;
  expires: number;
};

const MAX_ENTRIES = 400;
const MAX_TOTAL_BYTES = 64 * 1024 * 1024;
const MAX_ENTRY_BYTES = 4 * 1024 * 1024;

const entries = new Map<string, CachedFile>();
let totalBytes = 0;

export function cacheGet(key: string): CachedFile | null {
  const entry = entries.get(key);
  if (!entry) return null;
  if (entry.expires <= Date.now()) {
    entries.delete(key);
    totalBytes -= entry.body.byteLength;
    return null;
  }
  // Move the entry to the end so the oldest unused files leave first.
  entries.delete(key);
  entries.set(key, entry);
  return entry;
}

export function cachePut(key: string, entry: CachedFile): void {
  if (entry.body.byteLength > MAX_ENTRY_BYTES) return;
  const previous = entries.get(key);
  if (previous) {
    entries.delete(key);
    totalBytes -= previous.body.byteLength;
  }
  entries.set(key, entry);
  totalBytes += entry.body.byteLength;
  while (entries.size > MAX_ENTRIES || totalBytes > MAX_TOTAL_BYTES) {
    const oldest = entries.keys().next().value;
    if (oldest === undefined) break;
    const dropped = entries.get(oldest);
    entries.delete(oldest);
    if (dropped) totalBytes -= dropped.body.byteLength;
  }
}

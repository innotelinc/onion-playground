import {
  getAssetByName,
  getPageByPath,
  getSite,
  getSiteByOnion,
  listPages,
  normalisePath,
  recordVisit,
  type Site,
} from "./db";
import { mimeFor } from "./mime";
import { renderSite, renderStatusPage } from "./sites/render";

const BASE_HEADERS: Record<string, string> = {
  "cache-control": "no-cache",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow",
};

const HTML_HEADERS: Record<string, string> = {
  ...BASE_HEADERS,
  "content-type": "text/html; charset=utf-8",
  "content-security-policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

function plain(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: { ...BASE_HEADERS, "content-type": "text/plain; charset=utf-8" },
  });
}

function htmlPage(body: string, status: number, method: string): Response {
  return new Response(method === "HEAD" ? null : body, { status, headers: HTML_HEADERS });
}

export async function handlePublic(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const host = (req.headers.get("host") ?? "").split(":")[0]!.toLowerCase();

  if (!host.endsWith(".onion")) {
    return plain(421, "This port only serves onion services. Use the admin panel on the main port.");
  }

  const site = getSiteByOnion(host);
  if (!site) return plain(404, "No onion service is published at this address.");
  if (site.status === "paused") return htmlPage(renderStatusPage(site, 503, "Paused"), 503, req.method);
  if (site.status !== "live") return plain(404, "This onion service is not live.");

  if (url.pathname === "/robots.txt") {
    return new Response("User-agent: *\nDisallow: /\n", {
      headers: { ...BASE_HEADERS, "content-type": "text/plain; charset=utf-8" },
    });
  }

  if (url.pathname.startsWith("/__assets/")) {
    const name = decodeURIComponent(url.pathname.slice("/__assets/".length));
    if (!name || name.includes("/") || name.includes("..")) return plain(404, "Not found");
    const asset = getAssetByName(site.id, name);
    if (!asset) return plain(404, "File not found");
    return new Response(req.method === "HEAD" ? null : new Blob([asset.data as BlobPart]), {
      headers: {
        ...BASE_HEADERS,
        "cache-control": "public, max-age=300",
        "content-type": asset.mime || mimeFor(name),
        "content-length": String(asset.size),
      },
    });
  }

  let path: string;
  try {
    path = normalisePath(decodeURIComponent(url.pathname));
  } catch {
    return plain(400, "Bad path");
  }

  const page = getPageByPath(site.id, path);
  if (!page || page.published !== 1) {
    recordVisit(site.id, path, 404);
    return htmlPage(renderSite(site, null, [], { assetBase: "/__assets" }), 404, req.method);
  }

  recordVisit(site.id, path, 200);
  return htmlPage(renderSite(site, page, listPages(site.id), { assetBase: "/__assets" }), 200, req.method);
}

export function previewResponse(site: Site, pathname: string, method: string): Response {
  if (pathname.startsWith("/__assets/")) {
    const name = decodeURIComponent(pathname.slice("/__assets/".length));
    const asset = name && !name.includes("/") ? getAssetByName(site.id, name) : null;
    if (!asset) return plain(404, "File not found");
    return new Response(method === "HEAD" ? null : new Blob([asset.data as BlobPart]), {
      headers: { "content-type": asset.mime || mimeFor(name), "cache-control": "no-store" },
    });
  }

  let path: string;
  try {
    path = normalisePath(decodeURIComponent(pathname));
  } catch {
    return plain(400, "Bad path");
  }
  const page = getPageByPath(site.id, path);
  return new Response(
    method === "HEAD"
      ? null
      : renderSite(site, page, listPages(site.id), {
          assetBase: `/preview/${site.id}/__assets`,
          preview: true,
        }),
    {
      status: page ? 200 : 404,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
        "x-content-type-options": "nosniff",
        "content-security-policy":
          "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'none'; object-src 'none'; frame-ancestors 'self'; base-uri 'none'",
      },
    },
  );
}

export function findSite(id: string): Site | null {
  return getSite(id);
}

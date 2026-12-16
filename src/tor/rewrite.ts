const SKIP_SCHEME = /^(?:#|mailto:|tel:|javascript:|data:|blob:|about:|file:)/i;

export function proxiedUrl(url: string, safe: boolean): string {
  return `/proxy?u=${encodeURIComponent(url)}${safe ? "" : "&safe=0"}`;
}

/**
 * A path-style address for one file. Scripts that build their own URLs from the
 * current path stay inside the proxy, which a query string cannot do.
 */
export function pathProxyUrl(url: string, safe: boolean): string {
  const parsed = new URL(url);
  const search = parsed.search.replace(/^\?/, "");
  const query = search ? `?${search}${safe ? "" : "&safe=0"}` : safe ? "" : "?safe=0";
  return `/p/${parsed.protocol.replace(":", "")}/${parsed.host}${parsed.pathname}${query}`;
}

function hasTemplateMarker(value: string): boolean {
  return /<%|%>|\{\{|\}\}|\$\{/.test(value);
}

/**
 * Point a template URL (one that still holds a placeholder such as
 * `<%= relay.get('country') %>`) at the path proxy, without encoding the
 * placeholder. The page script fills it in later, and the browser then asks
 * the proxy for the real file.
 */
function templateProxyUrl(raw: string, pageUrl: string, safe: boolean): string | null {
  const value = raw.trim();
  if (!value || value.startsWith("/p/")) return null;
  let scheme: string;
  let host: string;
  let rest: string;
  const absolute = /^(https?):\/\/([^/?#]+)(.*)$/i.exec(value);
  const protocolRelative = /^\/\/([^/?#]+)(.*)$/.exec(value);
  if (absolute) {
    scheme = absolute[1].toLowerCase();
    host = absolute[2];
    rest = absolute[3] || "/";
  } else if (protocolRelative) {
    const base = new URL(pageUrl);
    scheme = base.protocol.replace(":", "");
    host = protocolRelative[1];
    rest = protocolRelative[2] || "/";
  } else if (value.startsWith("/")) {
    const base = new URL(pageUrl);
    scheme = base.protocol.replace(":", "");
    host = base.host;
    rest = value;
  } else {
    return null;
  }
  if (scheme !== "http" && scheme !== "https") return null;
  const cut = rest.indexOf("?");
  const path = cut < 0 ? rest : rest.slice(0, cut);
  const query = cut < 0 ? "" : rest.slice(cut + 1);
  const tail = [query, safe ? "" : "safe=0"].filter(Boolean).join("&");
  return `/p/${scheme}/${host}${path}${tail ? `?${tail}` : ""}`;
}

function resolve(raw: string, base: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  if (value.startsWith("/proxy?")) return null;
  if (SKIP_SCHEME.test(value)) return null;
  try {
    const url = new URL(value, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Rewrite every link and asset so it loads back through the proxy endpoint. */
export function rewriteHtml(html: string, pageUrl: string, options: { safe: boolean }): string {
  let out = html;

  if (options.safe) {
    out = out.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "");
    out = out.replace(/<script\b[^>]*\/?>/gi, "");
    out = out.replace(/<(iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
    out = out.replace(/<(iframe|embed|object)\b[^>]*\/?>/gi, "");
    out = out.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
    out = out.replace(/(\b(?:href|src)\s*=\s*)(["'])\s*javascript:[^"']*\2/gi, '$1$2#$2');
    out = out.replace(/<meta\b[^>]*http-equiv=["']?refresh["']?[^>]*>/gi, (tag) => {
      const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1];
      const target = content ? /url\s*=\s*([^;"']+)/i.exec(content)?.[1] : null;
      const next = target ? resolve(target, pageUrl) : null;
      return next ? `<meta http-equiv="refresh" content="0;url=${proxiedUrl(next, options.safe)}">` : "";
    });
  } else {
    out = out.replace(/<meta\b[^>]*http-equiv=["']?refresh["']?[^>]*>/gi, (tag) => {
      const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1];
      const target = content ? /url\s*=\s*([^;"']+)/i.exec(content)?.[1] : null;
      const next = target ? resolve(target, pageUrl) : null;
      return next ? `<meta http-equiv="refresh" content="0;url=${proxiedUrl(next, options.safe)}">` : tag;
    });
  }

  out = out.replace(/<base\b[^>]*>/gi, "");

  out = out.replace(
    /\b(href|src|action|poster|formaction)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, attr: string, _quoted: string, doubleQuoted?: string, singleQuoted?: string, bare?: string) => {
      const value = doubleQuoted ?? singleQuoted ?? bare ?? "";
      if (!value || SKIP_SCHEME.test(value)) return match;
      // A template (for example Underscore) fills in this value after the page
      // loads. Keep the markers as they are, or they get URL-encoded and stay
      // literal in the rendered page.
      if (hasTemplateMarker(value)) {
        const templated = templateProxyUrl(value, pageUrl, options.safe);
        return templated ? `${attr}="${templated}"` : match;
      }
      const target = resolve(value, pageUrl);
      if (!target) return match;
      return `${attr}="${proxiedUrl(target, options.safe)}"`;
    },
  );

  out = out.replace(/\bsrcset\s*=\s*("([^"]*)"|'([^']*)')/gi, (_match, _quoted, doubleQuoted, singleQuoted) => {
    const value = (doubleQuoted ?? singleQuoted ?? "") as string;
    if (hasTemplateMarker(value)) return `srcset="${value}"`;
    const parts = value.split(",").map((part) => {
      const [url, ...descriptors] = part.trim().split(/\s+/);
      const target = url ? resolve(url, pageUrl) : null;
      return target ? [proxiedUrl(target, options.safe), ...descriptors].join(" ") : part.trim();
    });
    return `srcset="${parts.join(", ")}"`;
  });

  out = out.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (match, _quote: string, value: string) => {
    if (hasTemplateMarker(value)) return match;
    const target = resolve(value, pageUrl);
    return target ? `url("${proxiedUrl(target, options.safe)}")` : match;
  });

  out = out.replace(
    /\bdata-main\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, _quoted: string, doubleQuoted?: string, singleQuoted?: string, bare?: string) => {
      const target = resolve(doubleQuoted ?? singleQuoted ?? bare ?? "", pageUrl);
      // Keep this path clean: require.js builds every later module from it.
      return target ? `data-main="${pathProxyUrl(target, true)}"` : match;
    },
  );

  out = out.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (match, attrs: string, body: string) => {
    if (/\bsrc\s*=/i.test(attrs)) return match;
    return `<script${attrs}>${rewriteScript(body, pageUrl, options.safe)}</script>`;
  });

  out = keepFormTarget(out);

  return out;
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * A GET form replaces the query of its action, which would drop `u` and `safe`.
 * Point the form at /proxy and pass the target in hidden fields instead.
 */
function keepFormTarget(html: string): string {
  return html.replace(/<form\b[^>]*>/gi, (tag) => {
    const method = /\bmethod\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]?.toLowerCase() ?? "get";
    if (method !== "get") return tag;
    const action = /\baction\s*=\s*"([^"]*)"/i.exec(tag)?.[1];
    if (!action || !action.startsWith("/proxy?")) return tag;
    const params = new URLSearchParams(action.slice(action.indexOf("?") + 1));
    const target = params.get("u");
    if (!target) return tag;
    const hidden =
      `<input type="hidden" name="u" value="${escapeAttr(target)}">` +
      (params.get("safe") === "0" ? '<input type="hidden" name="safe" value="0">' : "");
    return `${tag.replace(/\baction\s*=\s*"[^"]*"/i, 'action="/proxy"')}${hidden}`;
  });
}

/** Point absolute addresses inside a script at the path proxy. */
export function rewriteScript(source: string, scriptUrl: string, safe: boolean): string {
  const host = new URL(scriptUrl).host;
  const withFull = source.replace(/(["'])(https?:\/\/[^"'\s\\]{3,300})\1/g, (match, quote: string, url: string) => {
    try {
      const parsed = new URL(url);
      if (parsed.pathname.startsWith("/p/") && parsed.host === host) return match;
      return `${quote}${pathProxyUrl(parsed.toString(), true)}${quote}`;
    } catch {
      return match;
    }
  });
  return withFull.replace(/(["'])(\/(?!\/)[^"'\s\\]{1,300})\1/g, (match, quote: string, path: string) => {
    if (path.startsWith("/p/")) return match;
    // A path starts with a word, or is the bare root with a query. This keeps
    // regular expressions such as /\"/g from being mistaken for a path.
    if (!/^\/[A-Za-z0-9_-]{2,}(\/|\.)/.test(path) && !path.startsWith("/?")) return match;
    try {
      const absolute = new URL(path, scriptUrl);
      if (absolute.host !== host) return match;
      // No safe flag: require.js appends ".js" to this text, and a query would land after it.
      return `${quote}${pathProxyUrl(absolute.toString(), true)}${quote}`;
    } catch {
      return match;
    }
  });
}

/** A proxied path can end up inside another target when scripts join base and path. */
export function unwrapTarget(value: string): string {
  let current = value;
  for (let i = 0; i < 3; i += 1) {
    try {
      const parsed = new URL(current);
      const match = /^\/+(?:p\/)?(https?)\/([^/]+)(\/.*)?$/.exec(parsed.pathname);
      if (!match) break;
      current = `${match[1]}://${match[2]}${match[3] ?? "/"}${parsed.search}`;
    } catch {
      break;
    }
  }
  return current;
}

/** Read /p/<scheme>/<host><path>?<query> into a target address. */
export function pathProxyTarget(url: URL): { target: string; safe: boolean } | null {
  const rest = url.pathname.slice(3);
  const schemeEnd = rest.indexOf("/");
  if (schemeEnd < 0) return null;
  const scheme = rest.slice(0, schemeEnd);
  if (scheme !== "http" && scheme !== "https") return null;
  const afterScheme = rest.slice(schemeEnd + 1);
  const hostEnd = afterScheme.indexOf("/");
  const host = hostEnd < 0 ? afterScheme : afterScheme.slice(0, hostEnd);
  if (!host || host.includes("..") || !host.includes(".")) return null;
  const path = hostEnd < 0 ? "/" : afterScheme.slice(hostEnd);
  const params = new URLSearchParams(url.search);
  const safe = params.get("safe") !== "0";
  params.delete("safe");
  const query = params.toString();
  return { target: `${scheme}://${host}${path}${query ? `?${query}` : ""}`, safe };
}

export function rewriteCss(css: string, pageUrl: string, safe: boolean): string {
  let out = css.replace(/@import\s+(?:url\()?\s*(['"]?)([^)'";]+)\1\s*\)?/gi, (match, _quote, value: string) => {
    const target = resolve(value, pageUrl);
    return target ? `@import url("${proxiedUrl(target, safe)}")` : match;
  });
  out = out.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (match, _quote: string, value: string) => {
    const target = resolve(value, pageUrl);
    return target ? `url("${proxiedUrl(target, safe)}")` : match;
  });
  return out;
}

export function contentSecurityPolicy(safe: boolean): string {
  const base =
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; media-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'";
  return safe ? `${base}; script-src 'none'; frame-src 'none'` : `${base}; script-src 'self' 'unsafe-inline' 'unsafe-eval'`;
}

export function pageTitle(html: string): string {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "";
  return title.replace(/\s+/g, " ").trim().slice(0, 200);
}

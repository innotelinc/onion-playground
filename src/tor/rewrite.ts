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
      const target = resolve(value, pageUrl);
      if (!target) return match;
      return `${attr}="${proxiedUrl(target, options.safe)}"`;
    },
  );

  out = out.replace(/\bsrcset\s*=\s*("([^"]*)"|'([^']*)')/gi, (_match, _quoted, doubleQuoted, singleQuoted) => {
    const value = (doubleQuoted ?? singleQuoted ?? "") as string;
    const parts = value.split(",").map((part) => {
      const [url, ...descriptors] = part.trim().split(/\s+/);
      const target = url ? resolve(url, pageUrl) : null;
      return target ? [proxiedUrl(target, options.safe), ...descriptors].join(" ") : part.trim();
    });
    return `srcset="${parts.join(", ")}"`;
  });

  out = out.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (match, _quote: string, value: string) => {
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

  // TEMP DEBUG: record the file and line of every page error so it can be read back.
  if (!options.safe) {
    const trap =
      '<script>window.__proxyErrors=[];window.addEventListener("error",function(e){try{window.__proxyErrors.push({message:e.message,file:e.filename,line:e.lineno,column:e.colno,stack:(e.error&&e.error.stack)||""});}catch(x){}},true);</script>';
    if (/<head[^>]*>/i.test(out)) out = out.replace(/<head[^>]*>/i, (tag) => tag + trap);
  }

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

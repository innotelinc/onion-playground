import type { Page, Site } from "../db";
import { escapeHtml } from "../util";
import { markdownToHtml } from "./markdown";
import { palette } from "./theme";

export type RenderOptions = {
  /** Base path for uploaded assets, e.g. /__assets or /preview/<id>/__assets */
  assetBase: string;
  preview?: boolean;
  status?: number;
};

function navPages(site: Site, pages: Page[]): Page[] {
  return pages.filter((page) => page.published === 1 && page.show_in_nav === 1);
}

function siteCss(site: Site): string {
  const p = palette(site.theme);
  const accent = /^#[0-9a-f]{3,8}$/i.test(site.accent) ? site.accent : "#a78bfa";
  return `
:root{--accent:${accent};--bg:${p.bg};--surface:${p.surface};--text:${p.text};--muted:${p.muted};--border:${p.border};--code:${p.codeBg}}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:17px;line-height:1.68;-webkit-font-smoothing:antialiased}
a{color:var(--accent);text-underline-offset:3px;text-decoration-thickness:1px}
a:hover{opacity:.85}
.wrap{max-width:760px;margin:0 auto;padding:0 24px}
header.site{border-bottom:1px solid var(--border);padding:20px 0;margin-bottom:56px}
.bar{display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;font-weight:650;letter-spacing:-.015em;color:var(--text);text-decoration:none;font-size:17px}
.brand svg{width:22px;height:22px;flex:none;color:var(--accent)}
nav.site{display:flex;gap:20px;flex-wrap:wrap;font-size:14.5px}
nav.site a{color:var(--muted);text-decoration:none;padding:4px 0;border-bottom:1px solid transparent}
nav.site a:hover{color:var(--text)}
nav.site a.active{color:var(--text);border-bottom-color:var(--accent)}
main{min-height:52vh;padding-bottom:72px}
.prose{max-width:68ch}
.prose h1{font-size:2.1rem;line-height:1.2;letter-spacing:-.02em;margin:0 0 .6em}
.prose h2{font-size:1.45rem;line-height:1.3;letter-spacing:-.01em;margin:2.1em 0 .6em}
.prose h3{font-size:1.15rem;margin:1.8em 0 .5em}
.prose p{margin:0 0 1.15em}
.prose ul,.prose ol{padding-left:1.35em;margin:0 0 1.2em}
.prose li{margin:.3em 0}
.prose blockquote{margin:0 0 1.3em;padding:.2em 0 .2em 18px;border-left:2px solid var(--accent);color:var(--muted)}
.prose blockquote p:last-child{margin-bottom:0}
.prose code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.88em;background:var(--code);padding:.15em .4em;border-radius:5px}
.prose pre{background:var(--code);border:1px solid var(--border);border-radius:10px;padding:16px 18px;overflow:auto;font-size:13.5px;line-height:1.55;margin:0 0 1.4em}
.prose pre code{background:none;padding:0;font-size:inherit}
.prose img{max-width:100%;height:auto;border-radius:10px;display:block;margin:0 0 1.4em}
.prose hr{border:none;border-top:1px solid var(--border);margin:2.4em 0}
.prose table{width:100%;border-collapse:collapse;font-size:15px;margin:0 0 1.4em}
.prose th,.prose td{text-align:left;padding:8px 12px;border-bottom:1px solid var(--border)}
.prose th{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
footer.site{border-top:1px solid var(--border);padding:26px 0 46px;color:var(--muted);font-size:13.5px}
.footrow{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center}
.onion-chip{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;color:var(--muted);border:1px solid var(--border);border-radius:999px;padding:3px 10px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.notfound{text-align:center;padding:72px 0}
.notfound .code{font-family:ui-monospace,monospace;font-size:13px;letter-spacing:.2em;color:var(--accent);text-transform:uppercase}
.notfound h1{font-size:2.6rem;margin:.3em 0 .2em}
.notfound p{color:var(--muted);margin:0 0 2em}
.btn{display:inline-block;background:var(--accent);color:#0b0b12;text-decoration:none;font-weight:600;font-size:14.5px;padding:10px 18px;border-radius:8px}
.preview-badge{position:sticky;top:0;z-index:9;background:var(--accent);color:#0b0b12;font:600 12px/1 ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;padding:8px 16px;text-align:center}
@media (max-width:640px){body{font-size:16px}.prose h1{font-size:1.75rem}header.site{margin-bottom:36px;padding:16px 0}.bar{gap:14px}}
`;
}

const ONION_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c3.9 0 7 3.1 7 7 0 4.6-4.2 8.2-7 11-2.8-2.8-7-6.4-7-11 0-3.9 3.1-7 7-7Z"/><path d="M12 7.2c1.7 0 3 1.4 3 3.1 0 2.1-1.9 3.9-3 5.1-1.1-1.2-3-3-3-5.1 0-1.7 1.3-3.1 3-3.1Z"/></svg>`;

export function renderSite(site: Site, page: Page | null, pages: Page[], options: RenderOptions): string {
  const p = palette(site.theme);
  const nav = navPages(site, pages);
  const currentPath = page?.path ?? "/";
  const title = page ? (page.path === "/" ? site.name : `${page.title} · ${site.name}`) : `Not found · ${site.name}`;
  const description = site.description || `${site.name} on the Tor network`;

  const body = page
    ? (page.format === "html" ? page.body : markdownToHtml(page.body)).split("/__assets/").join(`${options.assetBase}/`)
    : `<div class="notfound"><div class="code">404 · offline</div><h1>This page is not here</h1><p>The address is correct, but no page lives at <code>${escapeHtml(
        currentPath,
      )}</code>.</p><a class="btn" href="/">Back to the start page</a></div>`;

  const navHtml = nav
    .map(
      (item) =>
        `<a href="${escapeHtml(item.path === "/" ? "/" : item.path)}"${
          item.path === currentPath ? ' class="active"' : ""
        }>${escapeHtml(item.title)}</a>`,
    )
    .join("");

  const footerNote = site.footer_note ? escapeHtml(site.footer_note) : `Published on the Tor network`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="referrer" content="no-referrer">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:type" content="website">
${site.onion_address ? `<meta property="og:url" content="http://${escapeHtml(site.onion_address)}/">` : ""}
<style>${siteCss(site)}</style>
</head>
<body>
${options.preview ? '<div class="preview-badge">Local preview · not on the Tor network</div>' : ""}
<header class="site"><div class="wrap bar">
  <a class="brand" href="/">${ONION_ICON}<span>${escapeHtml(site.name)}</span></a>
  <nav class="site">${navHtml}</nav>
</div></header>
<main><div class="wrap prose">${body}</div></main>
<footer class="site"><div class="wrap footrow">
  <span>${footerNote}</span>
  ${site.onion_address ? `<span class="onion-chip">${escapeHtml(site.onion_address)}</span>` : '<span class="onion-chip">local preview</span>'}
</div></footer>
</body>
</html>`;
}

export function renderStatusPage(site: Site, status: number, message: string): string {
  const p = palette(site.theme);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${status} · ${escapeHtml(site.name)}</title>
<style>${siteCss(site)}</style></head>
<body><main><div class="wrap"><div class="notfound" style="padding-top:120px">
<div class="code">${status}</div><h1>${escapeHtml(message)}</h1>
<p>This onion service is not available right now.</p>
</div></div></main></body></html>`;
}

export const themePreviewStyle = (id: string): string => {
  const p = palette(id);
  return `background:${p.preview};color:${p.text}`;
};

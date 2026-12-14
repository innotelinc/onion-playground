/* Onion Playground - admin client */

const app = document.getElementById("app");
const modalRoot = document.getElementById("modal-root");
const toastRoot = document.getElementById("toast-root");

const ICON = {
  onion:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3.9 0 7 3.1 7 7 0 4.6-4.2 8.2-7 11-2.8-2.8-7-6.4-7-11 0-3.9 3.1-7 7-7Z"/><path d="M12 7.2c1.7 0 3 1.4 3 3.1 0 2.1-1.9 3.9-3 5.1-1.1-1.2-3-3-3-5.1 0-1.7 1.3-3.1 3-3.1Z"/></svg>',
  globe:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/></svg>',
  activity:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3 8 4-16 3 8h4"/></svg>',
  settings:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
  plus:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  copy:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  external:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/></svg>',
  qr:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v2M14 20h3M20 19v2"/></svg>',
  refresh:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.6 5.7"/><path d="M20 5v6h-6"/></svg>',
  left:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  home:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
  star:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 10l6.1-.9z"/></svg>',
  upload:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
  key:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M17 17l2-2M14 14l2-2"/></svg>',
  alert:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg>',
  logout:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3"/><path d="M10 8l-4 4 4 4M6 12h10"/></svg>',
  edit:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16z"/></svg>',
  file:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7z"/><path d="M14 3v4h4"/></svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>',
  power:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v9"/><path d="M6.5 6.5a8 8 0 1 0 11 0"/></svg>',
  search:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
};

const state = {
  me: null,
  status: null,
  view: "sites",
  sites: [],
  site: null,
  siteTab: "overview",
  editor: null,
  editorDirty: false,
  showQr: false,
  browse: { url: "", safe: false, loading: false, bookmarks: [], history: [] },
  activity: [],
  confirm: null,
  busy: false,
};

const ONION_PICKS = [

  { name: "Tor Project", url: "http://2gzyxa5ihm7nsggfxnu52rck2vv4rvmdlkiu3zzui5du4xyclen53wid.onion/", tag: "TP" },
  { name: "Proton Mail", url: "http://protonmailrmez3lotccipshtkleegetolb73fuirgj7r4o4vfu7ozyd.onion/", tag: "PM" },
  { name: "BBC News", url: "http://bbcnewsd73hkzno2ini43t4gblxvycyac5aw4gnv7t2rccijh7745uqd.onion/", tag: "BB" },
];

/* ------------------------------- helpers -------------------------------- */

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

async function api(path, options = {}) {
  const init = { method: options.method || "GET", credentials: "same-origin", headers: {} };
  if (options.body !== undefined) {
    init.headers["content-type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }
  if (options.raw) init.body = options.raw;
  const response = await fetch(path, init);
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    state.me = { authenticated: false };
    render();
    throw new Error("Your session ended. Sign in again.");
  }
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function toast(message, kind = "ok") {
  const node = document.createElement("div");
  node.className = `toast ${kind}`;
  node.innerHTML = `<div>${esc(message)}</div>`;
  toastRoot.appendChild(node);
  setTimeout(() => node.remove(), kind === "error" ? 7000 : 3800);
}

function guard(fn) {
  return async (...args) => {
    if (state.busy) return;
    try {
      state.busy = true;
      await fn(...args);
    } catch (error) {
      toast(error.message || String(error), "error");
    } finally {
      state.busy = false;
    }
  };
}

function relative(iso) {
  if (!iso) return "never";
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  if (Number.isNaN(diff)) return "unknown";
  if (diff < 45_000) return "just now";
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)} min ago`;
  if (diff < 86_400_000) return `${Math.round(diff / 3_600_000)} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function proxySrc(url) {
  return `/proxy?u=${encodeURIComponent(url)}${state.browse.safe ? "" : "&safe=0"}`;
}

function searchUrl(query) {
  return `https://marginalia-search.com/search?query=${encodeURIComponent(
    query,
  )}`;
}

function resolveAddress(raw) {
  const value = String(raw || "").trim();
  if (!value) throw new Error("Enter an address");
  if (/^https?:\/\//i.test(value)) return value;
  if (/^[a-z2-7]{56}\.onion(\/|$)/i.test(value) || /^[\w-]+(\.[\w-]+)+(\/|$)/.test(value)) {
    return `http://${value}`;
  }
  return searchUrl(value);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied");
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    toast("Copied");
  }
}

async function loadStatus() {
  state.status = await api("/api/status");
}

async function loadSites() {
  state.sites = (await api("/api/sites")).sites;
}

async function openSite(id) {
  state.site = await api(`/api/sites/${id}`);
  state.view = "site";
  state.siteTab = "overview";
  state.editor = null;
  state.showQr = false;
  render();
}

/* -------------------------------- chrome -------------------------------- */

function torPill() {
  const tor = state.status?.tor;
  const mock = state.status?.mock;
  if (!tor) {
    return `<div class="tor-pill"><span class="dot warn"></span><div><b>Checking Tor</b>Connecting to the daemon</div></div>`;
  }
  if (mock) {
    return `<div class="tor-pill" data-tor-pill><span class="dot warn"></span><div><b>Simulation mode</b>No Tor daemon on this host</div></div>`;
  }
  if (!tor.connected) {
    return `<div class="tor-pill" data-tor-pill><span class="dot bad"></span><div><b>Tor offline</b>${esc(
      tor.error || "Control port not reachable",
    ).slice(0, 90)}</div></div>`;
  }
  return `<div class="tor-pill" data-tor-pill><span class="dot ok"></span><div><b>Tor connected</b>${tor.bootstrap}% · ${
    tor.circuits
  } circuit${tor.circuits === 1 ? "" : "s"}${tor.version ? ` · ${esc(tor.version)}` : ""}</div></div>`;
}

function renderSidebar() {
  const items = [
    { view: "sites", label: "Sites", icon: ICON.onion, count: state.status?.counts?.sites },
    { view: "browse", label: "Browse", icon: ICON.globe },
    { view: "activity", label: "Activity", icon: ICON.activity },
    { view: "settings", label: "Settings", icon: ICON.settings },
  ];
  return `<aside class="sidebar">
    <div class="brand">
      <div class="brand-mark">${ICON.onion}</div>
      <div><div class="brand-name">Onion Playground</div><div class="brand-sub">Tor sites &amp; browser</div></div>
    </div>
    <nav class="nav">
      <div class="nav-label">Workspace</div>
      ${items
        .map(
          (item) =>
            `<button class="nav-item${state.view === item.view || (item.view === "sites" && state.view === "site") ? " active" : ""}" data-action="nav" data-view="${item.view}">${item.icon}<span>${item.label}</span>${
              item.count !== undefined && item.count !== null ? `<span class="count">${item.count}</span>` : ""
            }</button>`,
        )
        .join("")}
    </nav>
    <div class="side-foot">
      ${torPill()}
      <button class="nav-item" data-action="logout">${ICON.logout}<span>Sign out</span></button>
    </div>
  </aside>`;
}

function noticeStrip() {
  const tor = state.status?.tor;
  if (!state.status) return "";
  if (state.status.mock) {
    return `<div class="notice warn">${ICON.alert}<div><b>Simulation mode.</b> No Tor daemon is running here. Onion addresses are placeholders and browsing is disabled. Start the container with <code>TOR_MOCK=0</code> for real Tor.</div></div>`;
  }
  if (!tor?.connected) {
    return `<div class="notice bad">${ICON.alert}<div><b>Tor is not connected.</b> ${esc(
      tor?.error || "The control port is not reachable.",
    )} <button class="btn small" data-action="tor-retry" style="margin-left:8px">Retry</button></div></div>`;
  }
  return "";
}

/* -------------------------------- views -------------------------------- */

function render() {
  if (!state.me) {
    app.className = "boot-screen";
    app.innerHTML = `<div class="boot-mark"></div><p>Opening Onion Playground…</p>`;
    return;
  }
  app.className = "";
  modalRoot.innerHTML = "";
  if (!state.me.authenticated) {
    app.innerHTML = renderLogin();
    afterRender();
    return;
  }
  app.innerHTML = `<div class="shell">${renderSidebar()}<main class="main"><div class="wrap">${renderView()}</div></main></div>`;
  afterRender();
}

function renderView() {
  switch (state.view) {
    case "browse":
      return renderBrowse();
    case "activity":
      return renderActivity();
    case "settings":
      return renderSettings();
    case "site":
      return state.site ? renderSite() : renderSites();
    default:
      return renderSites();
  }
}

function afterRender() {
  const safe = state.me?.authenticated && state.browse?.safe;
  if (state.view === "browse" && safe !== undefined) wireFrame();
}

function renderLogin() {
  return `<div class="auth"><div class="auth-card">
    <div class="auth-brand"><div class="brand-mark">${ICON.onion}</div><div><h1>Onion Playground</h1><p>Tor sites &amp; private browser</p></div></div>
    <p class="sub">Sign in to build onion services and browse through Tor.</p>
    <form data-form="login">
      <div class="field"><label for="password">Admin password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" autofocus required>
      </div>
      <div class="form-error" data-login-error hidden></div>
      <button class="btn primary" style="width:100%">Sign in</button>
    </form>
    <p class="auth-foot">First start? The generated password is in <code>data/admin-password.txt</code> and in the server log. Set <code>ADMIN_PASSWORD</code> to choose your own.</p>
  </div></div>`;
}

function renderSites() {
  const sites = state.sites;
  return `<div class="page-head">
      <div><h1>Sites</h1><p class="sub">Each site gets its own onion service. Pages are written here and served only through Tor.</p></div>
      <div class="head-actions"><button class="btn primary" data-action="new-site">${ICON.plus}New site</button></div>
    </div>
    ${noticeStrip()}
    ${
      sites.length === 0
        ? `<div class="empty">${ICON.onion}<h3>No sites yet</h3><p>Start from a template: a landing page, a blog, a link list or documentation. You can change every page later.</p><button class="btn primary" data-action="new-site">${ICON.plus}Create the first site</button></div>`
        : `<div class="site-grid">${sites.map(siteCard).join("")}</div>`
    }`;
}

function siteCard(site) {
  return `<article class="site-card" tabindex="0" data-action="open-site" data-id="${site.id}">
    <div class="site-card-top">
      <span class="badge ${esc(site.status)}">${esc(site.status)}</span>
      ${site.onion_address ? `<span class="inline tiny faint mono">${ICON.check}</span>` : '<span class="tiny faint">not published</span>'}
    </div>
    <h3>${esc(site.name)}</h3>
    <p class="desc">${esc(site.description || "No description yet.")}</p>
    <div class="site-address ${site.onion_address ? "" : "off"}">
      <span>${esc(site.onion_address || "no onion address")}</span>
      ${site.onion_address ? `<button class="btn small icon ghost" data-action="copy" data-copy="http://${esc(site.onion_address)}/" title="Copy address">${ICON.copy}</button>` : ""}
    </div>
    <div class="site-stats">
      <div><b>${site.pageCount}</b><span>pages</span></div>
      <div><b>${site.visits}</b><span>visits</span></div>
      <div><b>${site.last24h}</b><span>last 24h</span></div>
    </div>
  </article>`;
}

function renderSite() {
  const detail = state.site;
  const site = detail.site;
  return `<button class="back-link" data-action="nav" data-view="sites">${ICON.left}All sites</button>
    <div class="page-head">
      <div>
        <div class="inline mb-1"><span class="badge ${esc(site.status)}">${esc(site.status)}</span>${
          state.status?.mock ? '<span class="badge mock">simulation</span>' : ""
        }</div>
        <h1>${esc(site.name)}</h1>
        <p class="sub">${esc(site.description || "No description yet.")}</p>
      </div>
      <div class="head-actions">
        ${
          site.onion_address
            ? `<button class="btn" data-action="open-onion" data-url="http://${esc(site.onion_address)}/">${ICON.globe}Open in browser</button>`
            : ""
        }
        <button class="btn primary" data-action="edit-page" data-id="${homePage(detail)?.id || ""}">${ICON.edit}Edit home page</button>
      </div>
    </div>
    ${noticeStrip()}
    ${renderOnionPanel(site)}
    <div class="tabs">
      ${[
        ["overview", "Overview"],
        ["pages", `Pages (${detail.pages.length})`],
        ["files", `Files (${detail.assets.length})`],
        ["settings", "Settings"],
      ]
        .map(
          ([id, label]) =>
            `<button class="tab${state.siteTab === id ? " active" : ""}" data-action="site-tab" data-tab="${id}">${label}</button>`,
        )
        .join("")}
    </div>
    ${
      state.siteTab === "pages"
        ? state.editor
          ? renderEditor(detail)
          : renderPagesTab(detail)
        : state.siteTab === "files"
          ? renderFilesTab(detail)
          : state.siteTab === "settings"
            ? renderSiteSettings(detail)
            : renderOverview(detail)
    }`;
}

function homePage(detail) {
  return detail.pages.find((page) => page.path === "/");
}

function renderOnionPanel(site) {
  const tor = state.status?.tor;
  if (!site.onion_address) {
    return `<section class="card card-pad onion-panel">
      <div class="onion-main">
        <div class="onion-label">Onion address</div>
        <p class="onion-absent">This site has no onion service yet. Create one to publish it on the Tor network. The private key stays on this server, in the database.</p>
        <div class="check-line">${ICON.onion}<span>${tor?.connected ? "Tor is ready" : "Tor must be connected before you publish"}</span></div>
      </div>
      <div class="onion-side">
        <button class="btn primary" data-action="onion-create" data-id="${site.id}" ${tor?.connected || state.status?.mock ? "" : "disabled"}>${ICON.power}Create onion service</button>
      </div>
    </section>`;
  }
  return `<section class="card card-pad onion-panel">
    <div class="onion-main">
      <div class="onion-label">Onion address</div>
      <div class="onion-addr">
        <code>${esc(site.onion_address)}</code>
        <button class="btn small icon" data-action="copy" data-copy="http://${esc(site.onion_address)}/" title="Copy address">${ICON.copy}</button>
        <button class="btn small" data-action="open-onion" data-url="http://${esc(site.onion_address)}/">${ICON.globe}Open</button>
      </div>
      <div class="check-line">
        ${site.last_check_ok === 1 ? `<span class="dot ok"></span><span>Reachability check passed ${relative(site.last_check_at)}${site.last_check_ms ? ` · ${site.last_check_ms} ms` : ""}</span>` : site.last_check_ok === 0 ? `<span class="dot bad"></span><span>Last check failed ${relative(site.last_check_at)}${state.status?.mock ? " (simulation)" : ""}</span>` : `<span class="dot"></span><span>Not checked yet</span>`}
        <button class="btn small ghost" data-action="onion-check" data-id="${site.id}">Check now</button>
        <span class="sep faint">·</span>
        <span>Created ${relative(site.onion_created_at)}</span>
      </div>
    </div>
    <div class="onion-side">
      <div class="inline">
        <button class="btn small" data-action="qr-toggle">${ICON.qr}QR</button>
        ${
          site.status === "live"
            ? `<button class="btn small" data-action="onion-pause" data-id="${site.id}">${ICON.power}Pause</button>`
            : `<button class="btn small primary" data-action="onion-resume" data-id="${site.id}">${ICON.power}Resume</button>`
        }
        <button class="btn small danger" data-action="onion-delete" data-id="${site.id}">${ICON.trash}</button>
      </div>
      ${state.showQr ? `<div class="qr-box"><img src="/api/sites/${site.id}/qr?size=190" alt="QR code for the onion address"><p class="tiny faint" style="color:#333;text-align:center;margin-top:6px">Scan in a Tor app</p></div>` : ""}
    </div>
  </section>`;
}

function renderOverview(detail) {
  const visits = detail.visits;
  const chartMax = Math.max(1, ...visits.days.map((day) => day.count));
  return `<div class="stat-grid">
      <div class="stat"><div class="k">Visits, all time</div><div class="v">${visits.total}</div><div class="n">page views on the onion</div></div>
      <div class="stat"><div class="k">Last 24 hours</div><div class="v">${visits.last24h}</div><div class="n">no IP addresses stored</div></div>
      <div class="stat"><div class="k">Pages</div><div class="v">${detail.pages.length}</div><div class="n">${detail.pages.filter((p) => p.published).length} published</div></div>
      <div class="stat"><div class="k">Files</div><div class="v">${detail.assets.length}</div><div class="n">images, fonts, downloads</div></div>
    </div>
    <div class="split">
      <section class="card">
        <div class="card-head"><h2>Visits, last 14 days</h2><span class="sub">${visits.days.reduce((sum, day) => sum + day.count, 0)} total</span></div>
        <div class="card-pad">
          ${
            visits.total === 0
              ? `<div class="chart-empty">No visits yet. Open the onion address to see traffic here.</div>`
              : `<div class="chart">${visits.days
                  .map(
                    (day) =>
                      `<div class="bar" style="height:${Math.max(2, Math.round((day.count / chartMax) * 100))}%" title="${day.count} visit${day.count === 1 ? "" : "s"} on ${day.day}"></div>`,
                  )
                  .join("")}</div>
          <div class="chart-axis"><span>${esc(visits.days[0]?.day.slice(5) || "")}</span><span>${esc(visits.days[visits.days.length - 1]?.day.slice(5) || "")}</span></div>`
          }
          <div class="divider"></div>
          <div class="inline tiny faint">${ICON.key}<span>A visit is a page request. Referrers and IP addresses are never stored.</span></div>
        </div>
      </section>
      <section class="card">
        <div class="card-head"><h2>Top pages</h2><span class="sub">all time</span></div>
        ${
          visits.topPages.length === 0
            ? `<div class="card-pad muted small">No visits yet. Open the onion address in Tor Browser, or use the browser panel on this server.</div>`
            : `<div class="list">${visits.topPages
                .map(
                  (entry) =>
                    `<div class="list-row"><div class="grow"><div class="title mono">${esc(entry.path)}</div></div><span class="badge">${entry.count}</span></div>`,
                )
                .join("")}</div>`
        }
      </section>
    </div>
    <section class="card mt-2">
      <div class="card-head"><h2>How publishing works</h2></div>
      <div class="card-pad grid-2">
        <div>
          <p class="small muted">The server starts one onion service per site through the Tor control port, with a fresh Ed25519 key. The address is the public key, so it stays the same until you delete the service.</p>
          <p class="small muted mt-1">Tor forwards port 80 of the onion to an internal port on this server. Only sites marked live are served.</p>
        </div>
        <div class="notice info" style="margin:0">${ICON.alert}<div>Serving a site over Tor hides the server location, not the visitor's identity. Do not ask visitors for personal data.</div></div>
      </div>
    </section>`;
}

function renderPagesTab(detail) {
  if (detail.pages.length === 0) {
    return `<div class="empty">${ICON.file}<h3>No pages</h3><p>Add the first page. The home page usually lives at <code>/</code>.</p><button class="btn primary" data-action="page-new">${ICON.plus}New page</button></div>`;
  }
  return `<section class="card">
    <div class="card-head"><h2>Pages</h2><button class="btn small primary" data-action="page-new">${ICON.plus}New page</button></div>
    <div class="list">
      ${detail.pages
        .map(
          (page) => `<div class="list-row page-list-row" data-action="edit-page" data-id="${page.id}">
            <div class="grow">
              <div class="title">${esc(page.title)}</div>
              <div class="meta">${esc(page.path)} · ${esc(page.format)}</div>
            </div>
            ${page.published ? '<span class="badge live">published</span>' : '<span class="badge">draft</span>'}
            ${page.show_in_nav ? '<span class="badge">in nav</span>' : ""}
            <div class="actions"><button class="btn small" data-action="edit-page" data-id="${page.id}">${ICON.edit}Edit</button></div>
          </div>`,
        )
        .join("")}
    </div>
  </section>`;
}

function renderEditor(detail) {
  const page = state.editor.page;
  const siteId = detail.site.id;
  return `<form data-form="page-save" data-id="${page.id}">
    <div class="editor-grid">
      <div class="card card-pad">
        <div class="row">
          <div class="field" style="flex:2"><label>Title</label><input name="title" value="${esc(page.title)}" maxlength="120" required></div>
          <div class="field" style="flex:1"><label>Path</label><input name="path" class="mono" value="${esc(page.path)}" maxlength="180" required></div>
        </div>
        <div class="row">
          <div class="field"><label>Format</label><select name="format">
            <option value="markdown"${page.format === "markdown" ? " selected" : ""}>Markdown</option>
            <option value="html"${page.format === "html" ? " selected" : ""}>HTML</option>
          </select></div>
          <div class="field"><label>Nav order</label><input name="nav_order" type="number" value="${page.nav_order}" step="1"></div>
          <div class="field" style="gap:8px;justify-content:flex-end">
            <label class="check"><input type="checkbox" name="published"${page.published ? " checked" : ""}> Published</label>
            <label class="check"><input type="checkbox" name="show_in_nav"${page.show_in_nav ? " checked" : ""}> Show in navigation</label>
          </div>
        </div>
        <div class="field"><label>Body</label>
          <textarea name="body" class="code" spellcheck="false" placeholder="# Hello&#10;&#10;Write in Markdown.">${esc(page.body)}</textarea>
        </div>
        <div class="spread">
          <span class="tiny faint">Markdown: <code># title</code> · <code>**bold**</code> · <code>[link](/about)</code> · <code>![image](/__assets/pic.png)</code></span>
          <div class="inline">
            <button type="button" class="btn" data-action="page-cancel">Back</button>
            <button type="button" class="btn danger" data-action="page-delete" data-id="${page.id}">${ICON.trash}</button>
            <button class="btn primary">Save page</button>
          </div>
        </div>
      </div>
      <div>
        <div class="preview-head">
          <span>/preview/${siteId}${esc(page.path)}</span>
          <div class="inline">
            <button type="button" class="btn small" data-action="page-preview">${ICON.refresh}Refresh</button>
            <a class="btn small" href="/preview/${siteId}${esc(page.path)}" target="_blank" rel="noopener">${ICON.external}</a>
          </div>
        </div>
        <iframe class="preview-frame" id="page-preview" sandbox="allow-same-origin" title="Page preview" src="/preview/${siteId}${esc(page.path)}?v=${state.editor.version}"></iframe>
        <p class="tiny faint mt-1">Saved changes appear here after you press Save. The preview is local.</p>
      </div>
    </div>
  </form>`;
}

function renderFilesTab(detail) {
  return `<section class="card">
    <div class="card-head">
      <h2>Files</h2>
      <label class="btn small primary" style="cursor:pointer">${ICON.upload}Upload<input type="file" multiple hidden data-action="asset-upload"></label>
    </div>
    <div class="card-pad">
      ${
        detail.assets.length === 0
          ? `<div class="empty">${ICON.file}<h3>No files</h3><p>Upload images or documents, then link them in a page as <code>/__assets/name.png</code>.</p></div>`
          : `<div class="asset-grid">${detail.assets
              .map(
                (asset) => `<div class="asset">
                  <div class="thumb">${
                    asset.mime.startsWith("image/")
                      ? `<img src="/api/assets/${asset.id}" alt="${esc(asset.name)}" loading="lazy">`
                      : ICON.file
                  }</div>
                  <div class="name" title="${esc(asset.name)}">${esc(asset.name)}</div>
                  <div class="size">${(asset.size / 1024).toFixed(1)} KB</div>
                  <div class="actions">
                    <button class="btn small icon" data-action="copy" data-copy="/__assets/${esc(asset.name)}" title="Copy path">${ICON.copy}</button>
                    <button class="btn small icon ghost" data-action="asset-delete" data-id="${asset.id}" title="Delete">${ICON.trash}</button>
                  </div>
                </div>`,
              )
              .join("")}</div>`
      }
      <p class="tiny faint mt-2">Limit 4 MB per file. Files are stored in the database and served from the onion only.</p>
    </div>
  </section>`;
}

function renderSiteSettings(detail) {
  const site = detail.site;
  return `<div class="split">
    <section class="card">
      <div class="card-head"><h2>Site settings</h2></div>
      <div class="card-pad">
        <form data-form="site-save" data-id="${site.id}">
          <div class="field"><label>Name</label><input name="name" value="${esc(site.name)}" maxlength="80" required></div>
          <div class="field"><label>Description</label><input name="description" value="${esc(site.description)}" maxlength="400" placeholder="Shown under the title and in page metadata"></div>
          <div class="field"><label>Footer note</label><input name="footer_note" value="${esc(site.footer_note)}" maxlength="200" placeholder="Published on the Tor network"></div>
          <div class="row">
            <div class="field"><label>Theme</label><select name="theme">
              ${(state.status?.themes || [])
                .map((theme) => `<option value="${theme.id}"${site.theme === theme.id ? " selected" : ""}>${esc(theme.label)}</option>`)
                .join("")}
            </select></div>
            <div class="field" style="max-width:160px"><label>Accent</label>
              <div class="inline"><input type="color" name="accent_picker" value="${esc(site.accent)}"><input name="accent" class="mono" value="${esc(site.accent)}" maxlength="20" style="width:100px"></div>
            </div>
          </div>
          <button class="btn primary">Save changes</button>
        </form>
      </div>
    </section>
    <section class="card">
      <div class="card-head"><h2>Danger zone</h2></div>
      <div class="card-pad">
        <p class="small muted mb-2">Deleting the site removes its pages, files and onion key. The onion address cannot be recovered.</p>
        <button class="btn danger" data-action="site-delete" data-id="${site.id}">${ICON.trash}Delete this site</button>
        <div class="divider"></div>
        <div class="tiny faint">
          <div>Created ${relative(site.created_at)}</div>
          <div>Updated ${relative(site.updated_at)}</div>
          <div class="mono">id ${esc(site.id)}</div>
        </div>
      </div>
    </section>
  </div>`;
}

/* -------------------------------- browse -------------------------------- */

function renderBrowse() {
  const browse = state.browse;
  return `<div class="page-head">
      <div><h1>Browse</h1><p class="sub">Requests leave this server through the Tor network. Scripts are blocked unless you turn off safe mode.</p></div>
      <div class="head-actions">
        <button class="btn" data-action="browse-newnym">${ICON.refresh}New identity</button>
      </div>
    </div>
    ${noticeStrip()}
    <div class="browser${browse.loading ? " loading" : ""}" id="browser">
      <div class="browser-bar">
        <div class="browser-tools">
          <button class="btn icon ghost" data-action="browse-back" title="Back">${ICON.left}</button>
          <button class="btn icon ghost" data-action="browse-forward" title="Forward">${ICON.right}</button>
          <button class="btn icon ghost" data-action="browse-reload" title="Reload">${ICON.refresh}</button>
          <button class="btn icon ghost" data-action="browse-home" title="Start page">${ICON.home}</button>
        </div>
        <form class="addr-form" data-form="browse-go">
          <input class="input" name="url" data-browse-url value="${esc(browse.url)}" placeholder="Search, or open an onion address" autocomplete="off" spellcheck="false" aria-label="Address">
          <button class="btn primary" type="submit">${ICON.search}Open</button>
        </form>
        <div class="browser-tools">
          <label class="switch" title="Block scripts and frames"><input type="checkbox" data-action="browse-safe"${browse.safe ? " checked" : ""}> Safe</label>
          <button class="btn icon ghost" data-action="browse-bookmark" title="Bookmark this page">${ICON.star}</button>
        </div>
      </div>
      <div class="browser-stage">
        <div class="loading-bar"></div>
        ${
          browse.url
            ? `<iframe id="browse-frame" title="Tor browser" sandbox="allow-same-origin allow-forms allow-popups${
                browse.safe ? "" : " allow-scripts"
              }" src="${esc(proxySrc(browse.url))}"></iframe>`
            : renderStartPage()
        }
      </div>
      <div class="browser-status">
        <span>${browse.url ? esc(hostOf(browse.url)) : "Start page"}</span>
        <span class="sep">·</span>
        <span>${browse.safe ? "Scripts blocked" : "Scripts allowed"}</span>
        <span class="sep">·</span>
        <span>${state.status?.mock ? "Simulation mode: browsing is disabled" : "Traffic through Tor"}</span>
        <span class="grow"></span>
        <button class="btn small ghost" data-action="browse-clear-history">Clear history</button>
      </div>
    </div>`;
}

function renderStartPage() {
  const browse = state.browse;
  const pickHtml = (item) =>
    `<button class="pick" data-action="open-url" data-url="${esc(item.url)}">
      <span class="ico">${esc(item.tag || hostOf(item.url).slice(0, 2).toUpperCase())}</span>
      <span class="grow"><span class="t">${esc(item.name || hostOf(item.url))}</span><span class="u">${esc(hostOf(item.url))}</span></span>
    </button>`;
  return `<div class="start">
    <h2>Where to?</h2>
    <p class="lead">Type an address above, or start with a known onion service. Search uses Marginalia.</p>
    <div class="start-grid">
      <section class="start-section">
        <h3>Onion picks</h3>
        <div class="pick-list">${ONION_PICKS.map(pickHtml).join("")}</div>
      </section>
      <section class="start-section">
        <h3>Bookmarks</h3>
        <div class="pick-list">${
          browse.bookmarks.length === 0
            ? '<div class="start-empty">No bookmarks yet. Press the star while a page is open.</div>'
            : browse.bookmarks
                .map((bookmark) => `<div class="inline" style="width:100%">${pickHtml({ name: bookmark.title, url: bookmark.url })}<button class="btn icon small ghost" data-action="bookmark-delete" data-id="${bookmark.id}" title="Remove">${ICON.trash}</button></div>`)
                .join("")
        }</div>
      </section>
      <section class="start-section">
        <h3>Recent</h3>
        <div class="pick-list">${
          browse.history.length === 0
            ? '<div class="start-empty">Nothing yet. Pages you open appear here.</div>'
            : browse.history
                .slice(0, 8)
                .map((entry) => pickHtml({ name: entry.title || hostOf(entry.url), url: entry.url, tag: "R" }))
                .join("")
        }</div>
      </section>
    </div>
  </div>`;
}

function wireFrame() {
  const frame = document.getElementById("browse-frame");
  if (!frame) return;
  frame.addEventListener("load", () => {
    state.browse.loading = false;
    document.getElementById("browser")?.classList.remove("loading");
    try {
      const location = frame.contentWindow.location;
      if (location.pathname === "/proxy") {
        const target = new URL(location.href).searchParams.get("u");
        if (target) {
          state.browse.url = target;
          const input = document.querySelector("[data-browse-url]");
          if (input && document.activeElement !== input) input.value = target;
        }
      }
    } catch {
      // Cross-origin safety net; the proxy is same-origin, so this is rare.
    }
  });
}

function browseGo(raw) {
  const target = resolveAddress(raw);
  state.browse.url = target;
  state.browse.loading = true;
  const frame = document.getElementById("browse-frame");
  if (frame) {
    frame.src = proxySrc(target);
    document.getElementById("browser")?.classList.add("loading");
    return;
  }
  render();
}

async function refreshBrowseLists() {
  const [bookmarks, history] = await Promise.all([api("/api/bookmarks"), api("/api/history")]);
  state.browse.bookmarks = bookmarks.bookmarks;
  state.browse.history = history.history;
}

/* ------------------------------- activity ------------------------------- */

function renderActivity() {
  const events = state.status?.tor?.events || [];
  const kinds = state.activity.slice(0, 80);
  return `<div class="page-head">
      <div><h1>Activity</h1><p class="sub">What this server did: signs in, onion changes, uploads and browsing bookmarks. No visitor data.</p></div>
      <div class="head-actions"><button class="btn" data-action="activity-refresh">${ICON.refresh}Refresh</button></div>
    </div>
    ${noticeStrip()}
    <div class="split">
      <section class="card">
        <div class="card-head"><h2>Audit log</h2><span class="sub">${kinds.length} entries</span></div>
        ${
          kinds.length === 0
            ? '<div class="card-pad muted small">Nothing yet.</div>'
            : `<div class="card-pad timeline">${kinds
                .map(
                  (entry) => `<div class="event">
                    <div class="when">${new Date(entry.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}<br>${relative(entry.ts)}</div>
                    <div class="what"><div class="kind"><span class="kind-tag">${esc(entry.kind)}</span></div><div class="detail">${esc(entry.detail)}</div></div>
                  </div>`,
                )
                .join("")}</div>`
        }
      </section>
      <div>
        <section class="card">
          <div class="card-head"><h2>Tor daemon</h2><button class="btn small ghost" data-action="tor-retry">${ICON.refresh}Check</button></div>
          <div class="card-pad">
            ${torSummary()}
          </div>
        </section>
        <section class="card mt-2">
          <div class="card-head"><h2>Control port events</h2></div>
          <div class="card-pad">
            ${
              events.length === 0
                ? '<p class="small muted">No events.</p>'
                : `<div class="list">${events
                    .slice(-12)
                    .reverse()
                    .map((event) => `<div class="list-row" style="padding:7px 0"><div class="meta" style="white-space:normal">${esc(event)}</div></div>`)
                    .join("")}</div>`
            }
          </div>
        </section>
      </div>
    </div>`;
}

function torSummary() {
  const tor = state.status?.tor;
  if (!tor) return '<p class="small muted">Status not loaded.</p>';
  const rows = [
    ["State", tor.connected ? "connected" : "offline"],
    ["Bootstrap", `${tor.bootstrap}%`],
    ["Version", tor.version || "unknown"],
    ["Circuits", String(tor.circuits)],
    ["Mode", state.status.mock ? "simulation" : "live Tor"],
  ];
  return `<div class="list">${rows
    .map(
      ([key, value]) =>
        `<div class="list-row" style="padding:7px 0"><div class="grow small muted">${esc(key)}</div><div class="small mono">${esc(value)}</div></div>`,
    )
    .join("")}</div>${
    tor.error ? `<p class="small" style="color:#fca5a5;margin-top:10px">${esc(tor.error)}</p>` : ""
  }`;
}

/* ------------------------------- settings ------------------------------- */

function renderSettings() {
  const status = state.status;
  return `<div class="page-head">
      <div><h1>Settings</h1><p class="sub">Server access and system information.</p></div>
    </div>
    <div class="split">
      <section class="card">
        <div class="card-head"><h2>Admin password</h2></div>
        <div class="card-pad">
          <form data-form="password-save">
            <div class="field"><label>Current password</label><input name="current" type="password" autocomplete="current-password" required></div>
            <div class="field"><label>New password</label><input name="next" type="password" autocomplete="new-password" minlength="10" required>
              <span class="hint">At least 10 characters. All other sessions are signed out.</span></div>
            <button class="btn primary">Change password</button>
          </form>
        </div>
      </section>
      <div>
        <section class="card">
          <div class="card-head"><h2>System</h2></div>
          <div class="card-pad">
            <div class="list">
              <div class="list-row" style="padding:7px 0"><div class="grow small muted">Version</div><div class="small mono">${esc(status?.version || "")}</div></div>
              <div class="list-row" style="padding:7px 0"><div class="grow small muted">Mode</div><div class="small mono">${status?.mock ? "simulation" : "live Tor"}</div></div>
              <div class="list-row" style="padding:7px 0"><div class="grow small muted">Sites</div><div class="small mono">${status?.counts?.sites ?? 0}</div></div>
              <div class="list-row" style="padding:7px 0"><div class="grow small muted">Live onion services</div><div class="small mono">${status?.counts?.live ?? 0}</div></div>
              <div class="list-row" style="padding:7px 0"><div class="grow small muted">Pages</div><div class="small mono">${status?.counts?.pages ?? 0}</div></div>
              <div class="list-row" style="padding:7px 0"><div class="grow small muted">Password from env</div><div class="small mono">${state.me?.passwordFromEnv ? "yes" : "no"}</div></div>
            </div>
          </div>
        </section>
        <section class="card mt-2">
          <div class="card-head"><h2>Browsing history</h2></div>
          <div class="card-pad">
            <p class="small muted mb-2">History and bookmarks stay on this server. They are not sent anywhere.</p>
            <button class="btn danger" data-action="browse-clear-history">${ICON.trash}Clear browsing history</button>
          </div>
        </section>
        <section class="card mt-2">
          <div class="card-head"><h2>Notes</h2></div>
          <div class="card-pad small muted">
            <p>Onion private keys are stored in the server database. Back up <code>data/</code> to keep them.</p>
            <p class="mt-1">Published pages block scripts. Raw HTML pages that need JavaScript will not run.</p>
            <p class="mt-1">Browsing goes through the server's Tor circuit. Do not sign in to clearnet accounts you care about from this panel.</p>
          </div>
        </section>
      </div>
    </div>`;
}

/* -------------------------------- modal -------------------------------- */

function openModal(html) {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="modal-close"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  const input = modalRoot.querySelector("input, textarea, select");
  if (input) setTimeout(() => input.focus(), 40);
}

function closeModal() {
  modalRoot.innerHTML = "";
  if (state.confirm) {
    state.confirm(false);
    state.confirm = null;
  }
}

function confirmDialog({ title, message, label = "Confirm", danger = true }) {
  openModal(`<h2>${esc(title)}</h2><p class="sub">${message}</p>
    <div class="modal-actions">
      <button class="btn" data-action="confirm-no">Cancel</button>
      <button class="btn ${danger ? "danger" : "primary"}" data-action="confirm-yes">${esc(label)}</button>
    </div>`);
  return new Promise((resolve) => {
    state.confirm = resolve;
  });
}

function newSiteModal() {
  const templates = state.status?.templates || [];
  openModal(`<h2>New onion site</h2><p class="sub">Pick a starting point. Every page is editable.</p>
    <form data-form="new-site">
      <div class="field"><label>Site name</label><input name="name" maxlength="80" placeholder="My onion site" required></div>
      <div class="field"><span class="label">Template</span>
        <div class="template-grid">
          ${templates
            .map(
              (template, index) => `<label class="template-option">
                <input type="radio" name="template" value="${esc(template.id)}"${index === 0 ? " checked" : ""}>
                <div class="template-card" style="--swatch:${esc(template.accent)}"><div class="swatch"></div><b>${esc(template.label)}</b><span>${esc(template.summary)}</span></div>
              </label>`,
            )
            .join("")}
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn" data-action="modal-close">Cancel</button>
        <button class="btn primary">Create site</button>
      </div>
    </form>`);
}

function newPageModal() {
  openModal(`<h2>New page</h2><p class="sub">The path is the part after the onion address, e.g. <code>/about</code>.</p>
    <form data-form="page-new">
      <div class="field"><label>Title</label><input name="title" maxlength="120" placeholder="About" required></div>
      <div class="field"><label>Path</label><input name="path" class="mono" value="/new-page" maxlength="180" required></div>
      <div class="modal-actions">
        <button type="button" class="btn" data-action="modal-close">Cancel</button>
        <button class="btn primary">Create page</button>
      </div>
    </form>`);
}

/* ------------------------------- actions ------------------------------- */

function setSite(detail) {
  state.site = detail;
  state.sites = state.sites.map((site) =>
    site.id === detail.site.id ? { ...site, ...detail.site, pageCount: detail.pages.length } : site,
  );
}

async function openPage(pageId) {
  const detail = state.site;
  if (!detail) return;
  if (!pageId) {
    toast("This site has no home page yet", "error");
    return;
  }
  const page = detail.pages.find((entry) => entry.id === pageId);
  if (!page) return;
  state.editor = { page: { ...page }, version: Date.now() };
  state.editorDirty = false;
  state.siteTab = "pages";
  render();
}

const handlers = {
  nav: ({ dataset }) => {
    if (state.editorDirty && !window.confirm("Leave the editor without saving?")) return;
    state.view = dataset.view;
    state.editor = null;
    state.editorDirty = false;
    if (state.view === "sites") loadSites().catch(() => {});
    if (state.view === "activity") api("/api/activity").then((data) => { state.activity = data.activity; render(); }).catch(() => {});
    if (state.view === "browse") refreshBrowseLists().catch(() => {});
    render();
  },

  logout: async () => {
    await api("/api/auth/logout", { method: "POST" });
    state.me = { authenticated: false };
    state.status = null;
    state.sites = [];
    state.site = null;
    render();
  },

  "tor-retry": async () => {
    await api("/api/tor/refresh", { method: "POST" });
    await loadStatus();
    render();
    toast("Tor status refreshed");
  },

  "new-site": () => newSiteModal(),

  "open-site": async ({ dataset }) => {
    await openSite(dataset.id);
  },

  "site-tab": ({ dataset }) => {
    if (state.editorDirty && !window.confirm("Leave the editor without saving?")) return;
    state.siteTab = dataset.tab;
    state.editor = null;
    state.editorDirty = false;
    render();
  },

  copy: ({ dataset }) => copyText(dataset.copy || ""),

  "qr-toggle": () => {
    state.showQr = !state.showQr;
    render();
  },

  "onion-create": async ({ dataset }) => {
    toast("Creating onion service…");
    const detail = await api(`/api/sites/${dataset.id}/onion`, { method: "POST" });
    setSite(detail);
    await loadSites();
    render();
    toast(detail.site.onion_address ? `Live at ${detail.site.onion_address}` : "Onion service created");
    if (detail.site.onion_address) {
      try {
        await navigator.clipboard.writeText(`http://${detail.site.onion_address}/`);
      } catch {
        // Clipboard may be blocked on plain http; the address is on screen.
      }
    }
  },

  "onion-check": async ({ dataset }) => {
    const detail = await api(`/api/sites/${dataset.id}/onion/check`, { method: "POST" });
    setSite(detail);
    render();
    toast(detail.site.last_check_ok ? "The onion answered through Tor" : "The check did not pass", detail.site.last_check_ok ? "ok" : "error");
  },

  "onion-pause": async ({ dataset }) => {
    const ok = await confirmDialog({
      title: "Pause this onion service?",
      message: "The address stops answering until you resume. The key is kept, so the address stays the same.",
      label: "Pause service",
      danger: false,
    });
    if (!ok) return closeModal();
    const detail = await api(`/api/sites/${dataset.id}`, { method: "PATCH", body: { status: "paused" } });
    setSite(detail);
    render();
    toast("Onion service paused");
  },

  "onion-resume": async ({ dataset }) => {
    const detail = await api(`/api/sites/${dataset.id}`, { method: "PATCH", body: { status: "live" } });
    setSite(detail);
    render();
    toast("Onion service is live again");
  },

  "onion-delete": async ({ dataset }) => {
    const ok = await confirmDialog({
      title: "Delete the onion address?",
      message: "The private key is removed and the address cannot be recovered. Pages stay in the site.",
      label: "Delete onion",
    });
    if (!ok) return closeModal();
    const detail = await api(`/api/sites/${dataset.id}/onion`, { method: "DELETE" });
    setSite(detail);
    render();
    toast("Onion service deleted");
  },

  "open-onion": ({ dataset }) => {
    state.view = "browse";
    state.browse.url = dataset.url;
    state.browse.loading = true;
    refreshBrowseLists().catch(() => {});
    render();
  },

  "edit-page": ({ dataset }) => openPage(dataset.id),

  "page-new": () => newPageModal(),

  "page-cancel": () => {
    if (state.editorDirty && !window.confirm("Discard changes to this page?")) return;
    state.editor = null;
    state.editorDirty = false;
    render();
  },

  "page-preview": () => {
    const frame = document.getElementById("page-preview");
    if (frame && state.editor) frame.src = `/preview/${state.site.site.id}${state.editor.page.path}?v=${Date.now()}`;
  },

  "page-delete": async ({ dataset }) => {
    const ok = await confirmDialog({ title: "Delete this page?", message: "This cannot be undone.", label: "Delete page" });
    if (!ok) return closeModal();
    await api(`/api/pages/${dataset.id}`, { method: "DELETE" });
    state.editor = null;
    state.editorDirty = false;
    state.site = await api(`/api/sites/${state.site.site.id}`);
    render();
    toast("Page deleted");
  },

  "asset-upload": async (element) => {
    const files = element.files;
    if (!files || files.length === 0) return;
    const form = new FormData();
    for (const file of files) form.append("file", file);
    const response = await fetch(`/api/sites/${state.site.site.id}/assets`, {
      method: "POST",
      credentials: "same-origin",
      body: form,
    });
    const data = await response.json().catch(() => ({}));
    element.value = "";
    if (!response.ok) throw new Error(data.error || "Upload failed");
    state.site = await api(`/api/sites/${state.site.site.id}`);
    render();
    toast(`${files.length} file${files.length === 1 ? "" : "s"} uploaded`);
  },

  "asset-delete": async ({ dataset }) => {
    const ok = await confirmDialog({ title: "Delete this file?", message: "Pages that link to it will show a broken image.", label: "Delete file" });
    if (!ok) return closeModal();
    await api(`/api/sites/${state.site.site.id}/assets/${dataset.id}`, { method: "DELETE" });
    state.site = await api(`/api/sites/${state.site.site.id}`);
    render();
    toast("File deleted");
  },

  "site-delete": async ({ dataset }) => {
    const ok = await confirmDialog({
      title: "Delete this site?",
      message: "Pages, files, visit counts and the onion key are removed. The address cannot be recovered.",
      label: "Delete site",
    });
    if (!ok) return closeModal();
    await api(`/api/sites/${dataset.id}`, { method: "DELETE" });
    state.site = null;
    state.view = "sites";
    await loadSites();
    render();
    toast("Site deleted");
  },

  "browse-back": () => {
    try {
      document.getElementById("browse-frame")?.contentWindow.history.back();
    } catch {
      // ignore
    }
  },

  "browse-forward": () => {
    try {
      document.getElementById("browse-frame")?.contentWindow.history.forward();
    } catch {
      // ignore
    }
  },

  "browse-reload": () => {
    const frame = document.getElementById("browse-frame");
    if (!frame) return;
    state.browse.loading = true;
    document.getElementById("browser")?.classList.add("loading");
    frame.src = proxySrc(state.browse.url);
  },

  "browse-home": () => {
    state.browse.url = "";
    state.browse.loading = false;
    render();
  },

  "browse-safe": (element) => {
    state.browse.safe = element.checked;
    if (state.browse.url) {
      state.browse.loading = true;
      render();
    } else {
      render();
    }
  },

  "browse-bookmark": async () => {
    if (!state.browse.url) return toast("Open a page first", "error");
    const frame = document.getElementById("browse-frame");
    let title = hostOf(state.browse.url);
    try {
      if (frame?.contentDocument?.title) title = frame.contentDocument.title;
    } catch {
      // ignore
    }
    await api("/api/bookmarks", { method: "POST", body: { url: state.browse.url, title } });
    await refreshBrowseLists();
    toast("Bookmark saved");
  },

  "bookmark-delete": async ({ dataset }) => {
    const data = await api(`/api/bookmarks/${dataset.id}`, { method: "DELETE" });
    state.browse.bookmarks = data.bookmarks;
    render();
  },

  "browse-newnym": async () => {
    await api("/api/tor/newnym", { method: "POST" });
    toast("New identity requested");
    if (state.browse.url && !state.status?.mock) {
      const frame = document.getElementById("browse-frame");
      if (frame) frame.src = proxySrc(state.browse.url);
    }
  },

  "browse-clear-history": async () => {
    const ok = await confirmDialog({ title: "Clear browsing history?", message: "Bookmarks stay. This only clears the recent list.", label: "Clear history", danger: false });
    if (!ok) return closeModal();
    await api("/api/history", { method: "DELETE" });
    state.browse.history = [];
    render();
    toast("History cleared");
  },

  "open-url": ({ dataset }) => {
    browseGo(dataset.url);
  },

  "activity-refresh": async () => {
    const data = await api("/api/activity");
    state.activity = data.activity;
    await loadStatus();
    render();
  },

  "modal-close": () => closeModal(),

  "confirm-yes": () => {
    const resolve = state.confirm;
    state.confirm = null;
    modalRoot.innerHTML = "";
    if (resolve) resolve(true);
  },

  "confirm-no": () => {
    const resolve = state.confirm;
    state.confirm = null;
    modalRoot.innerHTML = "";
    if (resolve) resolve(false);
  },
};

document.addEventListener("click", (event) => {
  const element = event.target.closest("[data-action]");
  if (!element) return;
  const action = element.dataset.action;
  // A click inside the dialog bubbles to the backdrop, but must not close it.
  if (action === "modal-close" && element.classList.contains("modal-backdrop") && event.target !== element) return;
  const handler = handlers[action];
  if (!handler) return;
  event.preventDefault();
  event.stopPropagation();
  // A handler that waits for a dialog holds the busy lock. Dialog buttons must
  // still answer it, or the dialog can never close.
  const answersDialog = action === "confirm-yes" || action === "confirm-no" || action === "modal-close";
  Promise.resolve(answersDialog ? handler(element, event) : guard(handler)(element, event)).catch(() => {});
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  const kind = form.dataset.form;

  guard(async () => {
    if (kind === "login") {
      const password = form.elements.password.value;
      const errorBox = form.querySelector("[data-login-error]");
      try {
        await api("/api/auth/login", { method: "POST", body: { password } });
        state.me = await api("/api/auth/me");
        await loadStatus();
        await loadSites();
        state.view = "sites";
        render();
        toast("Signed in");
      } catch (error) {
        if (errorBox) {
          errorBox.hidden = false;
          errorBox.textContent = error.message;
        }
      }
      return;
    }

    if (kind === "new-site") {
      const name = form.elements.name.value.trim();
      const template = form.template.value;
      if (!name) return toast("Give the site a name", "error");
      const created = await api("/api/sites", { method: "POST", body: { name, template } });
      closeModal();
      await loadSites();
      state.site = created.site;
      state.view = "site";
      state.siteTab = "overview";
      render();
      toast("Site created");
      try {
        const detail = await api(`/api/sites/${created.site.site.id}/onion`, { method: "POST" });
        setSite(detail);
        await loadSites();
        render();
        toast(`Live at ${detail.site.onion_address}`);
      } catch (error) {
        toast(`Site created, but the onion service failed: ${error.message}`, "error");
      }
      return;
    }

    if (kind === "page-new") {
      const title = form.elements.title.value.trim();
      const path = form.elements.path.value.trim();
      if (!state.site) return;
      const data = await api(`/api/sites/${state.site.site.id}/pages`, {
        method: "POST",
        body: { title, path, body: `## ${title}\n\nWrite your page here.\n`, format: "markdown" },
      });
      closeModal();
      state.site = { ...state.site, pages: data.pages };
      await openPage(data.page.id);
      toast("Page created");
      return;
    }

    if (kind === "page-save") {
      if (!state.site) return;
      const payload = {
        title: form.elements.title.value,
        path: form.elements.path.value,
        format: form.elements.format.value,
        body: form.elements.body.value,
        nav_order: Number(form.elements.nav_order.value || 0),
        published: form.elements.published.checked,
        show_in_nav: form.elements.show_in_nav.checked,
      };
      const data = await api(`/api/pages/${form.dataset.id}`, { method: "PATCH", body: payload });
      state.site = { ...state.site, pages: data.pages };
      state.editor = { page: { ...data.page }, version: Date.now() };
      state.editorDirty = false;
      render();
      toast("Page saved");
      return;
    }

    if (kind === "site-save") {
      const payload = {
        name: form.elements.name.value,
        description: form.elements.description.value,
        footer_note: form.elements.footer_note.value,
        theme: form.elements.theme.value,
        accent: form.elements.accent.value,
      };
      const detail = await api(`/api/sites/${form.dataset.id}`, { method: "PATCH", body: payload });
      setSite(detail);
      render();
      toast("Site settings saved");
      return;
    }

    if (kind === "password-save") {
      await api("/api/auth/password", {
        method: "POST",
        body: { current: form.elements.current.value, next: form.elements.next.value },
      });
      form.reset();
      toast("Password changed");
      return;
    }

    if (kind === "browse-go") {
      const value = form.elements.url.value;
      browseGo(value);
      return;
    }
  })().catch(() => {});
});

document.addEventListener("input", (event) => {
  if (event.target.closest('form[data-form="page-save"]')) state.editorDirty = true;
  if (event.target.name === "accent_picker" && event.target.form) {
    const text = event.target.form.elements.accent;
    if (text) text.value = event.target.value;
  }
  if (event.target.name === "accent" && event.target.form) {
    const picker = event.target.form.elements.accent_picker;
    if (picker && /^#[0-9a-f]{6}$/i.test(event.target.value)) picker.value = event.target.value;
  }
});

document.addEventListener("change", (event) => {
  const action = event.target.dataset.action;
  if (action === "asset-upload") {
    guard(handlers["asset-upload"])(event.target, event).catch(() => {});
  }
});

const STATUS_KINDS = new Set([
  "auth.failure",
  "tor.newnym",
  "onion.create",
  "onion.restore",
  "onion.pause",
  "onion.delete",
]);

async function poll() {
  if (!state.me?.authenticated) return;
  try {
    await loadStatus();
    if (state.view === "browse" && state.me) {
      // refresh lightweight lists in the start page only
    }
    const pill = document.querySelector("[data-tor-pill]");
    if (pill) pill.outerHTML = torPill();
    if (state.view === "sites") {
      const fresh = await api("/api/sites");
      state.sites = fresh.sites;
      document.querySelectorAll(".site-grid").forEach((grid) => {
        grid.innerHTML = state.sites.map(siteCard).join("");
      });
    }
    if (state.view === "activity" && STATE_KINDS.size > 0 && !document.querySelector(".modal")) {
      const data = await api("/api/activity");
      if (data.activity.length !== state.activity.length) {
        state.activity = data.activity;
        if (!document.querySelector("textarea:focus, input:focus")) render();
      }
    }
  } catch {
    // The next poll retries; a 401 already shows the login screen.
  }
}

/* --------------------------------- boot --------------------------------- */

(async function boot() {
  try {
    state.me = await api("/api/auth/me");
  } catch {
    state.me = { authenticated: false };
  }
  if (state.me.authenticated) {
    try {
      await loadStatus();
      await loadSites();
      await refreshBrowseLists();
      const activity = await api("/api/activity");
      state.activity = activity.activity;
    } catch {
      // Individual views report their own errors.
    }
  }
  render();
  setInterval(poll, 10_000);
})();

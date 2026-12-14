# Onion Playground

Create and manage Tor onion services, and browse the web through Tor, from one web panel.

The server runs Tor, keeps one onion service per site, serves the pages you write, and proxies browsing through the same daemon.

## What it does

**Onion sites**

- Create a site from a template: landing page, blog, link list or documentation.
- Write pages in Markdown or raw HTML, with a live preview.
- Set the theme, accent colour and footer note.
- Upload images and files, then link them as `/__assets/name.png`.
- Each site gets its own Ed25519 onion service. The private key is stored in the database and re-added at boot, so the address survives restarts.
- Pause a service, resume it, or delete the address.
- Copy the address, show a QR code, and test reachability through Tor.
- Visit counts and top pages. No IP addresses and no referrers are stored.

**Browser**

- Open `.onion` and clearnet addresses through the server's Tor circuit.
- Safe mode blocks scripts, frames and event handlers by default.
- Bookmarks, recent history and a start page with known onion services.
- New identity (new circuit) in one click.

**Operations**

- Single admin password, signed session cookie, login rate limiting, origin checks.
- Audit log of sign-ins, onion changes and uploads.
- Keyboard-free status display: Tor bootstrap, version and built circuits.
- Docker image with Tor, a health check and a `/data` volume.

## Quick start (no Tor, UI only)

```bash
bun install
TOR_MOCK=1 bun run src/server.ts
```

Open `http://127.0.0.1:3000`. On first start the server prints a generated admin password and writes it to `data/admin-password.txt`.

Simulation mode makes fake addresses and disables browsing. Use it for UI work only.

## Run with Tor

On a Linux host with Tor installed:

```bash
sudo apt install tor
sudo sed -i 's/^#ControlPort 9051/ControlPort 9051/; s/^#CookieAuthentication 1/CookieAuthentication 1/' /etc/tor/torrc
sudo systemctl restart tor

TOR_COOKIE_PATH=/run/tor/control.authcookie ADMIN_PASSWORD=change-me bun run src/server.ts
```

Docker is easier:

```bash
cp .env.example .env
# set ADMIN_PASSWORD in .env
docker compose up -d --build
```

The container starts Tor itself, on `127.0.0.1:9050` (SOCKS) and `127.0.0.1:9051` (control).

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Admin panel port |
| `HOST` | `0.0.0.0` | Admin bind address |
| `PUBLIC_PORT` | `3001` | Port that onion traffic forwards to (internal) |
| `ONION_TARGET_HOST` / `ONION_TARGET_PORT` | `127.0.0.1` / `3001` | Where Tor sends onion requests |
| `DATA_DIR` | `./data` | SQLite database and Tor state |
| `ADMIN_PASSWORD` | empty | Admin password. If empty, one is generated on first start |
| `TOR_SOCKS_HOST` / `TOR_SOCKS_PORT` | `127.0.0.1` / `9050` | SOCKS proxy used for browsing |
| `TOR_CONTROL_HOST` / `TOR_CONTROL_PORT` | `127.0.0.1` / `9051` | Tor control port |
| `TOR_COOKIE_PATH` | empty | Control auth cookie. Otherwise set `TOR_CONTROL_PASSWORD` |
| `TOR_MOCK` | `0` | `1` runs without Tor (simulation) |
| `MAX_PROXY_BYTES` | `12582912` | Largest proxied response |

## How it works

- One Bun process serves two HTTP listeners: the admin panel on `PORT`, and onion pages on `PUBLIC_PORT`.
- Tor maps `Port=80` and `Port=443` of each onion service to `127.0.0.1:PUBLIC_PORT`. The `Host` header tells the app which site to serve.
- Onion services are created through the control port with `ADD_ONION NEW:ED25519-V3 Flags=Detach`. Detach keeps the service up if the app disconnects.
- Browsing uses the SOCKS proxy and rewrites links, forms, CSS and images through `/proxy?u=...`. Responses get a strict Content Security Policy.
- Bun's `fetch` speaks only HTTP proxies, so the server has a small SOCKS5 client (`src/tor/socks.ts`). It sends the host name through SOCKS, so Tor resolves `.onion` names and DNS never sees them.
- Live sites are checked through Tor every 5 minutes, and on demand from the site panel.

## Security model

- The panel is a single-trust-domain admin tool. Anyone with the password can control the server's Tor daemon.
- Requested addresses are limited to `http` and `https`. Loopback, private and link-local addresses are blocked before the request.
- Tor exit nodes cannot reach private networks, so the proxy cannot be used to scan the host network.
- Published pages block JavaScript. HTML pages that need scripts do not run.
- No visitor IP, user agent or referrer is stored. Only the path and status of each page view.
- This hides the server's location. It does not hide the visitor. Do not ask visitors for personal data.
- Treat `/data` as a secret: it holds onion private keys.

## API

All routes need the session cookie except `POST /api/auth/login` and `GET /api/auth/me`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/healthz` | Health check (no auth) |
| `GET` | `/api/status` | Tor state, counts, themes, templates |
| `GET/POST` | `/api/sites` | List, create |
| `GET/PATCH/DELETE` | `/api/sites/:id` | Read, update, delete |
| `POST/DELETE` | `/api/sites/:id/onion` | Publish or destroy the onion service |
| `POST` | `/api/sites/:id/onion/check` | Reachability test through Tor |
| `GET` | `/api/sites/:id/qr` | SVG QR code for the address |
| `GET/POST` | `/api/sites/:id/pages` | List, create |
| `PATCH/DELETE` | `/api/pages/:id` | Update, delete |
| `GET/POST` | `/api/sites/:id/assets` | List, upload (multipart) |
| `GET` | `/api/bookmarks`, `/api/history`, `/api/activity` | Browser data and audit log |
| `GET` | `/proxy?u=...` | Fetch a URL through Tor |
| `POST` | `/api/tor/newnym` | New circuit |

## Tests

```bash
bun test
bun run typecheck
```

The test suite covers the Tor control client (command framing, cookie authentication, `ADD_ONION`, `GETINFO` and error replies) against a fake control port. There is no test for the live Tor network.

## Deploy

See [docs/DEPLOY.md](docs/DEPLOY.md) for Coolify at `deploy.innotel.us` with the domain `tor.innotel.tech`.

# Deploy to Coolify

Target: `https://tor.innotel.tech` on the Coolify instance at `https://deploy.innotel.us`.

The container runs two processes: the Tor daemon and the Bun app. The app binds port `3000` for the admin panel and `127.0.0.1:3001` for onion traffic. Only port `3000` is public.

## 1. Push the code

Coolify builds from a Git repository.

```bash
git init
git add .
git commit -m "Onion Playground: Tor site builder and browser"
git remote add origin git@github.com:innotelinc/onion-playground.git
git push -u origin main
```

## 2. Add the DNS record

Create an `A` record (or `AAAA`) for `tor.innotel.tech` that points at the server that runs Coolify. Wait for it to resolve:

```bash
dig +short tor.innotel.tech
```

## 3. Create the application in Coolify

1. Open `https://deploy.innotel.us`.
2. Choose the project (or make one, for example `innotel`), then **+ New Resource**.
3. Select **Public Repository** (or your GitHub app) and enter the repository URL.
4. **Build pack**: `Dockerfile`. Keep the default `/Dockerfile` path.
5. **Ports exposed**: `3000`.
6. **Domain**: `https://tor.innotel.tech` with port `3000`.
7. **Health check**: path `/healthz`, port `3000`, interval `30s`, timeout `6s`, start period `60s`.

## 4. Environment variables

Set these in the Coolify **Environment Variables** tab:

| Name | Value | Notes |
| --- | --- | --- |
| `ADMIN_PASSWORD` | a long random string | Required. Generate with `openssl rand -base64 24`. |
| `TOR_MOCK` | `0` | Real Tor. `1` only for UI work with no daemon. |
| `DATA_DIR` | `/data` | Already set in the image. Keep it. |

Optional: `SESSION_SECRET` is not used. The app creates and stores its own signing secret in `/data`. `PORT`, `PUBLIC_PORT`, `TOR_*` already have correct defaults in the Dockerfile.

## 5. Persistent storage

Add a volume so onion keys and the database survive a redeploy:

- **Name**: `onion-data`
- **Destination**: `/data`

Without this volume, every redeploy rotates every onion address.

## 6. Deploy

Press **Deploy**. Watch the build log, then the runtime log. A healthy start looks like:

```
[entrypoint] starting Tor
[entrypoint] starting Onion Playground on port 3000
Onion Playground 1.0.0
Admin panel   http://127.0.0.1:3000
Tor state     connected
```

Tor bootstrap takes 10 to 60 seconds on a fresh container. If `Tor state` says `not connected`, read the Tor log lines above it.

## 7. First sign in

Open `https://tor.innotel.tech` and sign in with `ADMIN_PASSWORD`.

If you did not set `ADMIN_PASSWORD`, the app generated one and wrote it to `/data/admin-password.txt` inside the container:

```bash
docker exec -it <container> cat /data/admin-password.txt
```

Change it in **Settings** after the first sign in.

## 8. Publish the first onion site

1. **New site** → pick a template → the app creates the site and its onion service.
2. Wait for the address to appear (usually under 5 seconds).
3. Open the address in Tor Browser, or press **Open** in the site panel to load it through the server's circuit.
4. Press **Check now** to test reachability through Tor.

## Firewall and network notes

- No inbound port is needed for onion services. Tor makes outbound connections only.
- Allow outbound TCP `443` and `9001` (Tor relays), plus DNS, from the container.
- The container needs working DNS. `AutomapHostsOnResolve` and `ClientOnly` are already set.
- Do not put Tor behind an HTTP proxy that rewrites traffic. Tor needs raw TCP.
- Coolify's proxy terminates HTTPS. The app reads `X-Forwarded-Proto` to mark its session cookie `Secure`.

## Updates

Push to the branch Coolify watches, or press **Redeploy**. The data volume keeps the database, onion keys and admin password hash. On boot the server re-adds each live onion service from its stored key, so addresses do not change.

## Backup

Back up the whole volume:

```bash
docker run --rm -v onion-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/onion-data-$(date +%F).tar.gz -C /data .
```

The archive contains `onion.sqlite` and the Tor data directory. Treat it as a secret: the onion private keys are in it.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Tor state not connected` | Control port auth or daemon start failed | Check the log for `[warn]` lines; confirm `/var/run/tor/control.authcookie` exists |
| Onion created, check fails | Site paused, or app not on port 3001 | Confirm the site is live and `PUBLIC_PORT` is `3001` |
| `Simulation mode` banner | `TOR_MOCK=1` | Set `TOR_MOCK=0` and redeploy |
| Addresses change after deploy | `/data` volume missing | Add the volume and redeploy |
| Browsing returns 502 | Exit node blocked, or the address is down | Try **New identity**; test another onion |

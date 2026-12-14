#!/usr/bin/env bash
set -euo pipefail

DATA_DIR="${DATA_DIR:-/data}"
TOR_DATA_DIR="${TOR_DATA_DIR:-$DATA_DIR/tor}"
TORRC_PATH="${TORRC_PATH:-/etc/tor/torrc.generated}"

mkdir -p "$DATA_DIR" "$TOR_DATA_DIR" /var/run/tor

# A mounted volume replaces the image's ownership, so fix it at every start.
if id debian-tor >/dev/null 2>&1; then
  chown -R debian-tor:debian-tor "$TOR_DATA_DIR" /var/run/tor 2>/dev/null || true
fi
chmod 700 "$TOR_DATA_DIR" 2>/dev/null || true
chmod 755 /var/run/tor 2>/dev/null || true

cat > "$TORRC_PATH" <<EOF
User debian-tor
DataDirectory $TOR_DATA_DIR
SocksPort 127.0.0.1:${TOR_SOCKS_PORT:-9050}
ControlPort 127.0.0.1:${TOR_CONTROL_PORT:-9051}
CookieAuthentication 1
CookieAuthFile /var/run/tor/control.authcookie
CookieAuthFileGroupReadable 1
Log notice stdout
SafeLogging 1
AvoidDiskWrites 1
VirtualAddrNetworkIPv4 10.192.0.0/10
AutomapHostsOnResolve 1
ClientOnly 1
EOF

if [ "${TOR_DISABLE:-0}" = "1" ]; then
  echo "[entrypoint] TOR_DISABLE=1: starting without a Tor daemon (browsing will fail)"
else
  echo "[entrypoint] starting Tor"
  tor -f "$TORRC_PATH" &
  TOR_PID=$!
  echo "[entrypoint] Tor pid $TOR_PID"
fi

echo "[entrypoint] starting Onion Playground on port ${PORT:-3000}"
exec bun run src/server.ts

FROM oven/bun:1-debian

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    PUBLIC_PORT=3001 \
    ONION_TARGET_HOST=127.0.0.1 \
    ONION_TARGET_PORT=3001 \
    DATA_DIR=/data \
    TOR_SOCKS_HOST=127.0.0.1 \
    TOR_SOCKS_PORT=9050 \
    TOR_CONTROL_HOST=127.0.0.1 \
    TOR_CONTROL_PORT=9051 \
    TOR_COOKIE_PATH=/var/run/tor/control.authcookie \
    TOR_MOCK=0

RUN apt-get update \
    && apt-get install -y --no-install-recommends tor ca-certificates curl tini \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /data /var/run/tor

WORKDIR /app

COPY package.json bun.lock* ./
RUN bun install --production

COPY . .
RUN chmod +x /app/scripts/docker-entrypoint.sh

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=6s --start-period=45s --retries=3 \
    CMD curl -fsS http://127.0.0.1:3000/healthz || exit 1

ENTRYPOINT ["/usr/bin/tini", "-g", "--", "/app/scripts/docker-entrypoint.sh"]

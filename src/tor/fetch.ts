import { config } from "../config";

export type ProxyOptions = {
  method?: string;
  headers?: HeadersInit;
  body?: BodyInit | null;
  timeoutMs?: number;
  redirect?: RequestRedirect;
};

export class TorUnavailableError extends Error {}

/** Fetch a URL through the Tor SOCKS5 proxy. */
export async function torFetch(url: string, options: ProxyOptions = {}): Promise<Response> {
  if (config.mock) {
    throw new TorUnavailableError(
      "Simulation mode is on. The server has no Tor daemon, so browsing is disabled. Set TOR_MOCK=0 and run Tor.",
    );
  }

  const { timeoutMs = 45_000, ...rest } = options;

  return fetch(url, {
    ...rest,
    redirect: rest.redirect ?? "manual",
    signal: AbortSignal.timeout(timeoutMs),
    proxy: `socks5://${config.tor.socksHost}:${config.tor.socksPort}`,
    // Do not forward the admin cookie to the destination.
    credentials: "omit",
  } as RequestInit);
}

import { config } from "../config";
import { socksHttpRequest } from "./socks";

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

  const { timeoutMs = 45_000, method = "GET", headers, body } = options;
  let payload: Uint8Array | null = null;

  if (body !== null && body !== undefined) {
    if (typeof body === "string") payload = new TextEncoder().encode(body);
    else if (body instanceof Uint8Array) payload = body;
    else if (body instanceof ArrayBuffer) payload = new Uint8Array(body);
    else payload = new Uint8Array(await new Response(body).arrayBuffer());
  }

  return socksHttpRequest(new URL(url), { method, headers, body: payload, timeoutMs });
}

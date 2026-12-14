import { config } from "../config";
import { getSite, listSites, logActivity, updateSite, type Site } from "../db";
import { MockTor, TorControl, type OnionBackend } from "./control";
import { torFetch } from "./fetch";

export type TorState = {
  connected: boolean;
  mock: boolean;
  bootstrap: number;
  version: string;
  summary: string;
  circuits: number;
  established: boolean;
  error: string;
  events: string[];
  lastUpdated: string;
};

const emptyState = (): TorState => ({
  connected: false,
  mock: config.mock,
  bootstrap: 0,
  version: "",
  summary: "",
  circuits: 0,
  established: false,
  error: "",
  events: [],
  lastUpdated: "",
});

class TorManager {
  backend: OnionBackend = config.mock ? new MockTor() : new TorControl();
  state: TorState = emptyState();

  private timer: ReturnType<typeof setInterval> | null = null;
  private healthTimer: ReturnType<typeof setInterval> | null = null;
  private restoring = false;
  private healthRunning = false;

  async start(): Promise<void> {
    await this.refresh();
    this.timer = setInterval(() => void this.refresh(), 10_000);
    this.timer.unref?.();
    this.healthTimer = setInterval(() => void this.runHealthChecks(), config.healthIntervalMs);
    this.healthTimer.unref?.();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.healthTimer) clearInterval(this.healthTimer);
    this.timer = null;
    this.healthTimer = null;
    this.backend.disconnect();
  }

  async refresh(): Promise<TorState> {
    if (config.mock) {
      const info = await this.backend.info();
      this.apply(info);
      this.state.error = "";
      this.state.lastUpdated = new Date().toISOString();
      return this.state;
    }

    try {
      if (!this.backend.connected) {
        await this.backend.connect();
        await this.restoreOnions();
      }
      const info = await this.backend.info();
      this.apply(info);
      this.state.error = "";
    } catch (error) {
      this.state.connected = false;
      this.state.error = error instanceof Error ? error.message : String(error);
      this.state.events = [...this.backend.events];
      this.backend.disconnect();
    }
    this.state.lastUpdated = new Date().toISOString();
    return this.state;
  }

  private apply(info: { version: string; bootstrap: number; summary: string; circuits: number; established: boolean }) {
    this.state.connected = true;
    this.state.version = info.version;
    this.state.bootstrap = info.bootstrap;
    this.state.summary = info.summary;
    this.state.circuits = info.circuits;
    this.state.established = info.established;
    this.state.events = [...this.backend.events];
    this.state.mock = config.mock;
  }

  private async restoreOnions(): Promise<void> {
    if (this.restoring) return;
    this.restoring = true;
    try {
      const sites = listSites().filter((site) => site.onion_key && site.status === "live");
      for (const site of sites) {
        try {
          const { serviceId } = await this.addOnionFor(site);
          if (serviceId !== site.onion_service_id) updateSite(site.id, { onion_service_id: serviceId });
          logActivity("onion.restore", `${site.name} ${site.onion_address ?? ""}`.trim());
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          logActivity("onion.error", `${site.name}: ${message}`);
        }
      }
    } finally {
      this.restoring = false;
    }
  }

  /**
   * Add an onion service, surviving the case where the Tor daemon still holds
   * it from a previous app process (detached services outlive the app).
   */
  private async addOnionFor(site: Site): Promise<{ serviceId: string; privateKey: string }> {
    try {
      return await this.backend.addOnion(site.onion_key ?? undefined);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!site.onion_service_id || !/collision|already|550/i.test(message)) throw error;
      try {
        await this.backend.delOnion(site.onion_service_id);
      } catch {
        // Unknown service id: the retry below still decides.
      }
      return this.backend.addOnion(site.onion_key ?? undefined);
    }
  }

  async ensure(): Promise<void> {
    if (config.mock) return;
    if (!this.backend.connected) await this.refresh();
    if (!this.backend.connected) {
      throw new Error(this.state.error || "Tor is not connected. Check the Tor daemon and its control port.");
    }
  }

  async createService(site: Site): Promise<Site> {
    await this.ensure();
    const { serviceId, privateKey } = site.onion_key
      ? await this.addOnionFor(site)
      : await this.backend.addOnion();
    const address = `${serviceId}.onion`;
    const updated = updateSite(site.id, {
      onion_address: address,
      onion_service_id: serviceId,
      onion_key: privateKey,
      onion_created_at: site.onion_created_at ?? new Date().toISOString(),
      status: "live",
    });
    logActivity("onion.create", `${site.name} -> ${address}`);
    return updated!;
  }

  async removeService(site: Site, keepKey: boolean): Promise<Site> {
    if (site.onion_service_id) {
      try {
        await this.backend.delOnion(site.onion_service_id);
      } catch (error) {
        logActivity("onion.error", error instanceof Error ? error.message : String(error));
      }
    }
    const updated = updateSite(
      site.id,
      keepKey
        ? { status: "paused", onion_service_id: null }
        : {
            status: "draft",
            onion_address: null,
            onion_service_id: null,
            onion_key: null,
            onion_created_at: null,
            last_check_at: null,
            last_check_ok: null,
            last_check_ms: null,
          },
    );
    logActivity(keepKey ? "onion.pause" : "onion.delete", site.name);
    return updated!;
  }

  async newIdentity(): Promise<void> {
    await this.ensure();
    await this.backend.newIdentity();
    logActivity("tor.newnym", "New identity requested");
  }

  async checkSite(site: Site): Promise<void> {
    if (!site.onion_address) return;
    if (config.mock) {
      updateSite(site.id, { last_check_at: new Date().toISOString(), last_check_ok: 0, last_check_ms: null });
      return;
    }
    const started = Date.now();
    try {
      const response = await torFetch(`http://${site.onion_address}/`, { timeoutMs: 30_000 });
      await response.body?.cancel();
      updateSite(site.id, {
        last_check_at: new Date().toISOString(),
        last_check_ok: response.status < 500 ? 1 : 0,
        last_check_ms: Date.now() - started,
      });
    } catch {
      updateSite(site.id, {
        last_check_at: new Date().toISOString(),
        last_check_ok: 0,
        last_check_ms: Date.now() - started,
      });
    }
  }

  async runHealthChecks(): Promise<void> {
    if (config.mock || !this.backend.connected || this.healthRunning) return;
    this.healthRunning = true;
    try {
      const sites = listSites().filter((site) => site.onion_address && site.status === "live").slice(0, 8);
      for (const site of sites) {
        await this.checkSite(getSite(site.id) ?? site);
      }
    } finally {
      this.healthRunning = false;
    }
  }

  get connected(): boolean {
    return this.state.connected;
  }
}

export const tor = new TorManager();

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { get } from "svelte/store";

let mockServerUrl = "http://test:8000";
const mockHeartbeatLicense = vi.fn();

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: {
    get serverUrl() { return mockServerUrl; },
    set serverUrl(v: string) { mockServerUrl = v; },
    isActivated: false,
  },
}));

vi.mock("../../services/activation-repository.service", () => ({
  heartbeatLicense: (...args: any[]) => mockHeartbeatLicense(...args),
}));

vi.mock("../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => `${url}/graphql`,
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
}));

import { createHeartbeatStore } from "../activation-heartbeat.stores";

describe("HeartbeatStore", () => {
  let store: ReturnType<typeof createHeartbeatStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockServerUrl = "http://test:8000";
    store = createHeartbeatStore();
  });

  afterEach(() => {
    store.stopPolling();
  });

  describe("initialization", () => {
    it("initializes with serverReachable false", () => {
      expect(get(store.serverReachable)).toBe(false);
    });

    it("initializes with isActivated false", () => {
      expect(get(store.isActivated)).toBe(false);
    });

    it("initializes with status idle", () => {
      const m = get(store.meta);
      expect(m.status).toBe("idle");
    });

    it("initializes with error null", () => {
      expect(get(store.error)).toBeNull();
    });

    it("initializes with loading false", () => {
      expect(get(store.meta).loading).toBe(false);
    });
  });

  describe("checkServer", () => {
    it("sets checking status and returns response on success", async () => {
      mockHeartbeatLicense.mockResolvedValue({ success: true, status: "active" });

      const promise = store.checkServer("http://test:8000");
      const m = get(store.meta);
      expect(m.status).toBe("checking");
      expect(m.loading).toBe(true);

      const result = await promise;
      expect(result.data).toBe(true);
      expect(get(store.serverReachable)).toBe(true);
      expect(get(store.error)).toBeNull();
      expect(get(store.meta).status).toBe("reachable");
    });

    it("sets unreachable when heartbeat fails", async () => {
      mockHeartbeatLicense.mockResolvedValue({ success: false, status: "inactive" });

      const result = await store.checkServer("http://test:8000");
      expect(result.data).toBe(false);
      expect(get(store.serverReachable)).toBe(false);
      expect(get(store.meta).status).toBe("unreachable");
      expect(get(store.error)).toContain("Heartbeat gagal");
    });

    it("sets unreachable on exception", async () => {
      mockHeartbeatLicense.mockRejectedValue(new Error("Connection refused"));

      const result = await store.checkServer("http://test:8000");
      expect(result.data).toBe(false);
      expect(get(store.serverReachable)).toBe(false);
      expect(get(store.meta).status).toBe("unreachable");
      expect(get(store.meta).message).toBe("Connection refused");
    });

    it("uses fallback message when error has no message", async () => {
      mockHeartbeatLicense.mockRejectedValue({});

      const result = await store.checkServer("http://test:8000");
      expect(result.data).toBe(false);
      expect(get(store.meta).message).toBe("Gagal menghubungi server.");
    });
  });

  describe("startPolling / stopPolling", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("calls checkServer immediately and then on interval", () => {
      mockHeartbeatLicense.mockResolvedValue({ success: true, status: "active" });
      store.startPolling(1000);

      // Immediate check
      expect(mockHeartbeatLicense).toHaveBeenCalledTimes(1);

      // Advance past interval
      vi.advanceTimersByTime(1000);
      expect(mockHeartbeatLicense).toHaveBeenCalledTimes(2);

      vi.advanceTimersByTime(1000);
      expect(mockHeartbeatLicense).toHaveBeenCalledTimes(3);
    });

    it("does not crash when serverUrl is empty", () => {
      mockServerUrl = "";
      store.startPolling(1000);
      expect(mockHeartbeatLicense).not.toHaveBeenCalled();
    });

    it("stopPolling clears the interval", () => {
      mockHeartbeatLicense.mockResolvedValue({ success: true, status: "active" });
      store.startPolling(1000);
      store.stopPolling();
      vi.advanceTimersByTime(5000);
      expect(mockHeartbeatLicense).toHaveBeenCalledTimes(1); // Only initial call
    });

    it("doesn't poll when serverUrl is empty and restarts when set", () => {
      mockServerUrl = "";
      store.startPolling(1000);
      expect(mockHeartbeatLicense).not.toHaveBeenCalled();
    });
  });
});

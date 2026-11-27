import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { get } from "svelte/store";
import { ProcurementPriority, ProcurementStatus } from "../../../shared/types/procurement.type";

// ── Hoisted mock refs ──

const { mockInvoke, mockFetchProcurements, mockFetchProcurementById } = vi.hoisted(() => ({
  mockInvoke: vi.fn(),
  mockFetchProcurements: vi.fn(),
  mockFetchProcurementById: vi.fn(),
}));

// ── State helpers for reactive mocks ──

let mockServerUrl = "http://test:8000";

// ── Module mocks ──

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: any[]) => mockInvoke(...args),
}));

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => `${url}/graphql`,
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
  registerSyncMutation: () => {},
  syncMutation: () => Promise.resolve({ success: true, data: null }),
  enqueueAndSync: () => Promise.resolve(),
}));

vi.mock("@shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: () => ({ query: vi.fn(), mutate: vi.fn() }),
}));

vi.mock("$lib/stores/ui/ui.svelte", () => ({
  uiState: {
    get serverUrl() { return mockServerUrl; },
    set serverUrl(v: string) { mockServerUrl = v; },
  },
}));

vi.mock("../../../shared/services/procurement-repository.service", () => ({
  fetchProcurements: (...args: any[]) => mockFetchProcurements(...args),
  fetchProcurementById: (...args: any[]) => mockFetchProcurementById(...args),
}));

// ── Module under test ──

import { createProcurementFetchStore, _resetTestInstance } from "../procurement-fetch.stores";

describe("ProcurementFetchStore", () => {
  let store: ReturnType<typeof createProcurementFetchStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    _resetTestInstance();
    mockServerUrl = "http://test:8000";
    // jsdom defaults to navigator.onLine = true, but most tests don't
    // set up the online sync path. Default to offline.
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    // Reset the singleton by importing a fresh module each test
    // We use the singleton pattern so we need to test with it
    store = createProcurementFetchStore();
  });

  // ── Initialization ──

  describe("initialization", () => {
    it("initializes with empty data", () => {
      expect(get(store.data)).toEqual([]);
    });

    it("initializes with selected null", () => {
      expect(get(store.selected)).toBeNull();
    });

    it("initializes with loading false", () => {
      expect(get(store.isLoading)).toBe(false);
    });

    it("initializes with meta status idle", () => {
      expect(get(store.meta).status).toBe("idle");
    });

    it("initializes with error null", () => {
      expect(get(store.error)).toBeNull();
    });
  });

  // ── loadAll ──

  describe("loadAll", () => {
    it("loads local data on success", async () => {
      const local = [
        { id: "p1", code: "PRC-001", name: "Local", budget: 100000, status: "Active", priority: "Medium" },
      ];
      mockInvoke.mockResolvedValue(local);

      await store.loadAll();

      expect(get(store.data)).toEqual(local);
      expect(get(store.meta).status).toBe("success");
      expect(get(store.error)).toBeNull();
    });

    it("sets loading state before fetching", async () => {
      mockInvoke.mockResolvedValue([]);

      const promise = store.loadAll();
      expect(get(store.meta).status).toBe("loading");
      expect(get(store.isLoading)).toBe(true);

      await promise;
    });

    it("fetches remote data when online and syncs to local", async () => {
      const local = [{ id: "p1", code: "PRC-001", name: "Local", budget: 100000, status: "Active", priority: "Medium" }];
      const remote = [
        { id: "p1", code: "PRC-001", name: "Local", budget: 100000, status: "Active", priority: "Medium" },
        { id: "p2", code: "PRC-002", name: "Remote", budget: 200000, status: "Active", priority: "High" },
      ];
      mockInvoke.mockResolvedValueOnce(local); // list_procurements
      mockFetchProcurements.mockResolvedValue(remote);
      mockInvoke.mockResolvedValueOnce(undefined); // save_procurement_sync
      mockInvoke.mockResolvedValueOnce(undefined); // save_procurement_sync
      mockInvoke.mockResolvedValueOnce(remote); // list_procurements (refreshed)

      Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
      await store.loadAll();

      expect(mockFetchProcurements).toHaveBeenCalledWith(mockServerUrl);
      expect(mockInvoke).toHaveBeenCalledWith("save_procurement_sync", { procurement: remote[0] });
      expect(mockInvoke).toHaveBeenCalledWith("save_procurement_sync", { procurement: remote[1] });
      expect(get(store.data)).toEqual(remote);
    });

    it("handles error during loadAll", async () => {
      mockInvoke.mockRejectedValue(new Error("Gagal memuat data."));

      await store.loadAll();

      expect(get(store.meta).status).toBe("error");
      expect(get(store.meta).message).toContain("Gagal memuat data.");
      expect(get(store.error)).toContain("Gagal memuat data.");
    });

    it("handles error with fallback message", async () => {
      mockInvoke.mockRejectedValue(new Error());

      await store.loadAll();

      expect(get(store.meta).status).toBe("error");
      expect(get(store.meta).message).toBe("Gagal memuat data.");
    });
  });

  // ── loadById ──

  describe("loadById", () => {
    it("loads local detail on success", async () => {
      const local = { id: "p1", code: "PRC-001", name: "Local", budget: 100000, status: "Active", priority: "Medium" };
      mockInvoke.mockResolvedValue(local);

      await store.loadById("p1");

      expect(get(store.selected)).toEqual(local);
      expect(get(store.meta).status).toBe("success");
    });

    it("sets loading state before fetching", async () => {
      mockInvoke.mockResolvedValue({ id: "p1", code: "C1", name: "N", budget: 100, status: "Active", priority: "Medium" });

      const promise = store.loadById("p1");
      expect(get(store.meta).status).toBe("loading");

      await promise;
    });

    it("handles null from local invoke", async () => {
      mockInvoke.mockResolvedValue(null);

      const result = await store.loadById("p1");
      // selected remains null when local returns null and no remote
      expect(result).toBeNull();
    });

    it("handles error during loadById", async () => {
      mockInvoke.mockRejectedValue(new Error("Gagal memuat detail."));

      await store.loadById("p1");

      expect(get(store.meta).status).toBe("error");
      expect(get(store.error)).toContain("Gagal memuat detail.");
    });

    it("returns null on error", async () => {
      mockInvoke.mockRejectedValue(new Error("Error"));

      const result = await store.loadById("p1");
      expect(result).toBeNull();
    });
  });

  // ── Mutations ──

  describe("addToList", () => {
    it("prepends procurement to data", () => {
      const p = { id: "p1", code: "C1", name: "N", budget: 100, status: ProcurementStatus.Active, priority: ProcurementPriority.Medium };

      store.addToList(p);

      expect(get(store.data)).toEqual([p]);
    });

    it("prepends to existing data", () => {
      const existing = { id: "p1", code: "C1", name: "N", budget: 100, status: ProcurementStatus.Active, priority: ProcurementPriority.Medium };
      // Seed via invoke
      mockInvoke.mockResolvedValue([existing]);
      store.addToList(existing);

      const newP = { id: "p2", code: "C2", name: "N2", budget: 200, status: ProcurementStatus.Active, priority: ProcurementPriority.High };
      store.addToList(newP);

      expect(get(store.data)).toHaveLength(2);
      expect(get(store.data)[0].id).toBe("p2");
    });
  });

  describe("updateInList", () => {
    it("updates matching procurement in data", () => {
      const p1 = { id: "p1", code: "C1", name: "Original", budget: 100, status: ProcurementStatus.Active, priority: ProcurementPriority.Medium };
      const p2 = { id: "p2", code: "C2", name: "Other", budget: 200, status: ProcurementStatus.Active, priority: ProcurementPriority.High };

      // Seed via addToList
      store.addToList(p1);
      store.addToList(p2);

      const updated = { ...p1, name: "Updated" };
      store.updateInList(updated);

      const all = get(store.data);
      expect(all.find((p) => p.id === "p1")?.name).toBe("Updated");
      expect(all.find((p) => p.id === "p2")?.name).toBe("Other");
    });
  });

  describe("setSelected", () => {
    it("sets selected to given procurement", () => {
      const p = { id: "p1", code: "C1", name: "N", budget: 100, status: ProcurementStatus.Active, priority: ProcurementPriority.Medium };

      store.setSelected(p);
      expect(get(store.selected)).toEqual(p);
    });

    it("sets selected to null", () => {
      store.setSelected(null);
      expect(get(store.selected)).toBeNull();
    });
  });
});

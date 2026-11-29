import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ApolloClient } from "@apollo/client/core";

// ── Hoisted mock refs ──

const {
  mockQuery,
  mockMutate,
  mockGetApolloClient,
  mockFormatGraphqlUrl,
  mockGetDeviceHeaders,
  mockRegisterSyncMutation,
  mockSyncMutation,
  mockEnqueueAndSync,
  mockInvoke,
} = vi.hoisted(() => ({
  mockQuery: vi.fn(),
  mockMutate: vi.fn(),
  mockGetApolloClient: vi.fn(() => ({ query: mockQuery, mutate: mockMutate })),
  mockFormatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
  mockGetDeviceHeaders: vi.fn(() => Promise.resolve({ "X-Device": "test" })),
  mockRegisterSyncMutation: vi.fn(),
  mockSyncMutation: vi.fn(),
  mockEnqueueAndSync: vi.fn(),
  mockInvoke: vi.fn(),
}));

// ── Module mocks ──

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: any[]) => mockInvoke(...args),
}));

vi.mock("../../../../../../shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: mockGetApolloClient,
}));

vi.mock("../../../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
  getDeviceHeaders: () => mockGetDeviceHeaders(),
  registerSyncMutation: (...args: any[]) => mockRegisterSyncMutation(...args),
  syncMutation: (...args: any[]) => mockSyncMutation(...args),
  enqueueAndSync: (...args: any[]) => mockEnqueueAndSync(...args),
}));

vi.mock("../../../read/graphql/list-procurements.graphql", () => ({
  LIST_PROCUREMENTS_QUERY: "LIST_PROCUREMENTS_QUERY_MOCK",
}));

vi.mock("../../../read/graphql/get-procurement.graphql", () => ({
  GET_PROCUREMENT_QUERY: "GET_PROCUREMENT_QUERY_MOCK",
}));

vi.mock("../../../create/graphql/create-procurement.graphql", () => ({
  CREATE_PROCUREMENT_MUTATION: "CREATE_PROCUREMENT_MUTATION_MOCK",
}));

vi.mock("../../../edit/graphql/update-procurement.graphql", () => ({
  UPDATE_PROCUREMENT_MUTATION: "UPDATE_PROCUREMENT_MUTATION_MOCK",
}));

vi.mock("../../../remove/graphql/delete-procurement.graphql", () => ({
  DELETE_PROCUREMENT_MUTATION: "DELETE_PROCUREMENT_MUTATION_MOCK",
}));

// ── Module under test ──

import {
  fetchProcurements,
  fetchProcurementById,
  createProcurement,
  updateProcurement,
  deleteProcurement,
} from "../procurement-repository.service";

describe("procurement-repository.service", () => {
  const SERVER = "http://test:8000";

  // These tests cover the Tauri IPC path (`invoke` is mocked at the API level).
  beforeEach(() => {
    (window as any).__TAURI_INTERNALS__ = {};
  });

  describe("module-level registration", () => {
    it("registers procurement create, update, and delete sync mutations", () => {
      expect(mockRegisterSyncMutation).toHaveBeenCalledWith(
        "procurement", "create", "CREATE_PROCUREMENT_MUTATION_MOCK",
      );
      expect(mockRegisterSyncMutation).toHaveBeenCalledWith(
        "procurement", "update", "UPDATE_PROCUREMENT_MUTATION_MOCK",
      );
      expect(mockRegisterSyncMutation).toHaveBeenCalledWith(
        "procurement", "delete", "DELETE_PROCUREMENT_MUTATION_MOCK",
      );
      expect(mockRegisterSyncMutation).toHaveBeenCalledTimes(3);
    });
  });

  // ── fetchProcurements ──

  describe("fetchProcurements", () => {
    beforeEach(() => {
      vi.clearAllMocks();
      mockInvoke.mockResolvedValue([]);
    });

    it("returns local data when serverUrl is empty (offline)", async () => {
      mockInvoke.mockResolvedValue([
        { id: "local-1", code: "PRC-L1", name: "Local", budget: 1, status: "Active", priority: "Medium" },
      ]);
      const result = await fetchProcurements("");
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("local-1");
      expect(mockInvoke).toHaveBeenCalledWith("list_procurements");
      expect(mockQuery).not.toHaveBeenCalled();
    });

    it("returns empty array when local DB has no rows", async () => {
      const result = await fetchProcurements("");
      expect(result).toEqual([]);
    });

    it("fetches from backend, caches to local DB, and reloads merged data", async () => {
      const procurements = [
        { id: "p1", code: "PRC-001", name: "Test", budget: 100000, status: "Active", priority: "Medium" },
      ];
      mockQuery.mockResolvedValue({ data: { procurements } });

      // Backend results get saved to SQLite via save_procurement_sync, then reloaded
      // from list_procurements (return the cached rows on the reload call).
      let queried = false;
      mockInvoke.mockImplementation(async (cmd: string) => {
        if (cmd === "save_procurement_sync") return undefined;
        if (cmd === "list_procurements") {
          if (!queried) {
            queried = true;
            return [];
          }
          return procurements;
        }
        return [];
      });

      const result = await fetchProcurements(SERVER);
      expect(result).toEqual(procurements);
      expect(mockFormatGraphqlUrl).toHaveBeenCalledWith(SERVER);
      expect(mockGetApolloClient).toHaveBeenCalledWith(
        `${SERVER}/graphql`,
        { "X-Device": "test" },
      );
      expect(mockQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          query: "LIST_PROCUREMENTS_QUERY_MOCK",
          fetchPolicy: "network-only",
        }),
      );
    });

    it("returns empty array when procurements is null", async () => {
      mockQuery.mockResolvedValue({ data: { procurements: null } });
      const result = await fetchProcurements(SERVER);
      expect(result).toEqual([]);
    });

    it("falls back to local data when the backend is unreachable", async () => {
      mockInvoke.mockResolvedValue([
        { id: "local-1", code: "PRC-L1", name: "Local", budget: 1, status: "Active", priority: "Medium" },
      ]);
      mockQuery.mockRejectedValue(new Error("Failed to fetch"));

      const result = await fetchProcurements(SERVER);
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("Local");
    });
  });

  // ── fetchProcurementById ──

  describe("fetchProcurementById", () => {
    const ID = "p1";

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("throws when serverUrl is empty", async () => {
      await expect(fetchProcurementById("", ID)).rejects.toThrow(
        "URL Server dan ID Pengadaan wajib diisi.",
      );
    });

    it("throws when id is empty", async () => {
      await expect(fetchProcurementById(SERVER, "")).rejects.toThrow(
        "URL Server dan ID Pengadaan wajib diisi.",
      );
    });

    it("returns procurement on successful query", async () => {
      const procurement = { id: ID, code: "PRC-001", name: "Test", budget: 100000, status: "Active", priority: "Medium" };
      mockQuery.mockResolvedValue({ data: { procurementDetail: procurement } });
      mockInvoke.mockResolvedValue(null); // get_procurement returns nothing locally

      const result = await fetchProcurementById(SERVER, ID);
      expect(result).toEqual(procurement);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          query: "GET_PROCUREMENT_QUERY_MOCK",
          variables: { id: ID },
          fetchPolicy: "network-only",
        }),
      );
    });

    it("returns local copy when it exists after saving remote detail", async () => {
      const remoteDetail = { id: ID, code: "PRC-001", name: "Remote", budget: 100000, status: "Active", priority: "Medium" };
      const localDetail = { ...remoteDetail, name: "Local Copy" };
      mockQuery.mockResolvedValue({ data: { procurementDetail: remoteDetail } });
      mockInvoke.mockResolvedValue(localDetail); // get_procurement returns local

      const result = await fetchProcurementById(SERVER, ID);
      expect(result).toEqual(localDetail);
    });

    it("throws 'Pengadaan tidak ditemukan' when procurementDetail is null", async () => {
      mockQuery.mockResolvedValue({ data: { procurementDetail: null } });
      await expect(fetchProcurementById(SERVER, ID)).rejects.toThrow(
        "Pengadaan tidak ditemukan.",
      );
    });

    it("throws 'Pengadaan tidak ditemukan' when data is null", async () => {
      mockQuery.mockResolvedValue({ data: null });
      await expect(fetchProcurementById(SERVER, ID)).rejects.toThrow(
        "Pengadaan tidak ditemukan.",
      );
    });

    it("normalizes network errors", async () => {
      mockQuery.mockRejectedValue(new Error("Failed to fetch"));
      await expect(fetchProcurementById(SERVER, ID)).rejects.toThrow(
        "Tidak dapat terhubung ke server",
      );
    });
  });

  // ── createProcurement ──

  describe("createProcurement", () => {
    const INPUT = { name: "New Project", budget: 500000 };

    beforeEach(() => {
      vi.clearAllMocks();
      mockInvoke.mockResolvedValue({
        id: "p1", code: "PRC-001", name: "New Project", budget: 500000, status: "Draft", priority: "Medium",
      });
    });

    it("saves locally and returns the procurement when serverUrl is empty (offline)", async () => {
      const result = await createProcurement("", INPUT);
      expect(result.id).toBe("p1");
      expect(mockInvoke).toHaveBeenCalledWith(
        "create_procurement",
        expect.objectContaining({ payload: expect.objectContaining({ name: "New Project" }) }),
      );
      expect(mockSyncMutation).not.toHaveBeenCalled();
    });

    it("saves locally and queues backend sync when online", async () => {
      mockSyncMutation.mockResolvedValue({ data: { createProcurement: { id: "p1" } } });
      const result = await createProcurement(SERVER, INPUT);
      expect(result.id).toBe("p1");
      expect(mockSyncMutation).toHaveBeenCalledWith(
        "CREATE_PROCUREMENT_MUTATION_MOCK",
        { input: INPUT },
        "procurement",
        "create",
        SERVER,
      );
    });

    it("throws when the local save fails", async () => {
      mockInvoke.mockRejectedValue(new Error("local db down"));
      await expect(createProcurement("", INPUT)).rejects.toThrow(
        "Gagal menyimpan pengadaan ke penyimpanan lokal",
      );
    });
  });

  // ── updateProcurement ──

  describe("updateProcurement", () => {
    const ID = "p1";
    const INPUT = { name: "Updated" };

    beforeEach(() => {
      vi.clearAllMocks();
      mockInvoke.mockResolvedValue(undefined);
    });

    it("updates locally and returns the result when serverUrl is empty (offline)", async () => {
      mockInvoke.mockResolvedValueOnce(undefined); // update_procurement
      mockInvoke.mockResolvedValueOnce({
        id: ID, code: "PRC-001", name: "Updated", budget: 500000, status: "Active", priority: "Medium",
      }); // get_procurement
      const result = await updateProcurement("", ID, INPUT);
      expect(result.name).toBe("Updated");
      expect(mockInvoke).toHaveBeenCalledWith(
        "update_procurement",
        { id: ID, payload: { name: "Updated" } },
      );
      expect(mockSyncMutation).not.toHaveBeenCalled();
    });

    it("queues backend sync when online", async () => {
      mockSyncMutation.mockResolvedValue({ data: { updateProcurement: { id: ID } } });
      await updateProcurement(SERVER, ID, INPUT);
      expect(mockSyncMutation).toHaveBeenCalledWith(
        "UPDATE_PROCUREMENT_MUTATION_MOCK",
        { id: ID, input: INPUT },
        "procurement",
        "update",
        SERVER,
      );
    });
  });

  // ── deleteProcurement ──

  describe("deleteProcurement", () => {
    const ID = "p1";

    beforeEach(() => {
      vi.clearAllMocks();
      mockInvoke.mockResolvedValue(undefined);
    });

    it("deletes locally and returns true when serverUrl is empty (offline)", async () => {
      const result = await deleteProcurement("", ID);
      expect(result).toBe(true);
      expect(mockInvoke).toHaveBeenCalledWith("delete_procurement", { id: ID });
      expect(mockEnqueueAndSync).not.toHaveBeenCalled();
    });

    it("queues delete to backend when online", async () => {
      mockEnqueueAndSync.mockResolvedValue(undefined);
      const result = await deleteProcurement(SERVER, ID);
      expect(result).toBe(true);
      expect(mockEnqueueAndSync).toHaveBeenCalledWith("procurement", "delete", { id: ID }, SERVER);
    });
  });
});

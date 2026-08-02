import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Hoisted mock refs ──

const {
  mockQuery,
  mockMutate,
  mockGetApolloClient,
  mockFormatGraphqlUrl,
  mockGetDeviceHeaders,
  mockRegisterSyncMutation,
  mockSyncMutation,
} = vi.hoisted(() => ({
  mockQuery: vi.fn(),
  mockMutate: vi.fn(),
  mockGetApolloClient: vi.fn(() => ({ query: mockQuery, mutate: mockMutate })),
  mockFormatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
  mockGetDeviceHeaders: vi.fn(() => Promise.resolve({ "X-Device": "test" })),
  mockRegisterSyncMutation: vi.fn(),
  mockSyncMutation: vi.fn(),
}));

// ── Module mocks ──

vi.mock("../../../../../shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: mockGetApolloClient,
}));

vi.mock("../../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
  getDeviceHeaders: () => mockGetDeviceHeaders(),
  registerSyncMutation: (...args: any[]) => mockRegisterSyncMutation(...args),
  syncMutation: (...args: any[]) => mockSyncMutation(...args),
}));

vi.mock("../../graphql/list-procurements.graphql", () => ({
  LIST_PROCUREMENTS_QUERY: "LIST_PROCUREMENTS_QUERY_MOCK",
}));

vi.mock("../../graphql/get-procurement.graphql", () => ({
  GET_PROCUREMENT_QUERY: "GET_PROCUREMENT_QUERY_MOCK",
}));

vi.mock("../../graphql/create-procurement.graphql", () => ({
  CREATE_PROCUREMENT_MUTATION: "CREATE_PROCUREMENT_MUTATION_MOCK",
}));

vi.mock("../../graphql/update-procurement.graphql", () => ({
  UPDATE_PROCUREMENT_MUTATION: "UPDATE_PROCUREMENT_MUTATION_MOCK",
}));

// ── Module under test ──

import {
  fetchProcurements,
  fetchProcurementById,
  createProcurement,
  updateProcurement,
} from "../procurement-repository.service";

describe("procurement-repository.service", () => {
  const SERVER = "http://test:8000";

  describe("module-level registration", () => {
    it("registers procurement create and update sync mutations", () => {
      expect(mockRegisterSyncMutation).toHaveBeenCalledWith(
        "procurement", "create", "CREATE_PROCUREMENT_MUTATION_MOCK",
      );
      expect(mockRegisterSyncMutation).toHaveBeenCalledWith(
        "procurement", "update", "UPDATE_PROCUREMENT_MUTATION_MOCK",
      );
      expect(mockRegisterSyncMutation).toHaveBeenCalledTimes(2);
    });
  });

  // ── normalizeError (internal, exercised via fetchProcurements/fetchProcurementById) ──

  describe("normalizeError (internal)", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('returns translated error for "failed to fetch"', async () => {
      mockQuery.mockRejectedValue(new Error("failed to fetch"));
      await expect(fetchProcurements(SERVER)).rejects.toThrow(
        "Tidak dapat terhubung ke server",
      );
    });

    it('returns translated error for "networkerror"', async () => {
      mockQuery.mockRejectedValue(new Error("networkerror"));
      await expect(fetchProcurements(SERVER)).rejects.toThrow(
        "Tidak dapat terhubung ke server",
      );
    });

    it('returns translated error for "network error"', async () => {
      mockQuery.mockRejectedValue(new Error("network error"));
      await expect(fetchProcurements(SERVER)).rejects.toThrow(
        "Tidak dapat terhubung ke server",
      );
    });

    it('returns translated error for "load error"', async () => {
      mockQuery.mockRejectedValue(new Error("load error"));
      await expect(fetchProcurements(SERVER)).rejects.toThrow(
        "Tidak dapat terhubung ke server",
      );
    });

    it("passes through non-network errors", async () => {
      mockQuery.mockRejectedValue(new Error("GraphQL error: field not found"));
      await expect(fetchProcurements(SERVER)).rejects.toThrow(
        "GraphQL error: field not found",
      );
    });

    it("wraps non-Error thrown values via String()", async () => {
      mockQuery.mockRejectedValue("string error");
      await expect(fetchProcurements(SERVER)).rejects.toThrow("string error");
    });
  });

  // ── fetchProcurements ──

  describe("fetchProcurements", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("returns empty array when serverUrl is empty", async () => {
      const result = await fetchProcurements("");
      expect(result).toEqual([]);
      expect(mockQuery).not.toHaveBeenCalled();
    });

    it("returns procurements on successful query", async () => {
      const procurements = [
        { id: "p1", code: "PRC-001", name: "Test", budget: 100000, status: "Active", priority: "Medium" },
      ];
      mockQuery.mockResolvedValue({ data: { procurements } });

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

    it("throws normalizeError'd error on network error", async () => {
      mockQuery.mockRejectedValue(new Error("Failed to fetch"));
      await expect(fetchProcurements(SERVER)).rejects.toThrow(
        "Tidak dapat terhubung ke server",
      );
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
        "URL Server dan ID Proyek wajib diisi.",
      );
    });

    it("throws when id is empty", async () => {
      await expect(fetchProcurementById(SERVER, "")).rejects.toThrow(
        "URL Server dan ID Proyek wajib diisi.",
      );
    });

    it("returns procurement on successful query", async () => {
      const procurement = { id: ID, code: "PRC-001", name: "Test", budget: 100000, status: "Active", priority: "Medium" };
      mockQuery.mockResolvedValue({ data: { procurementDetail: procurement } });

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

    it("throws 'Proyek tidak ditemukan' when procurementDetail is null", async () => {
      mockQuery.mockResolvedValue({ data: { procurementDetail: null } });
      await expect(fetchProcurementById(SERVER, ID)).rejects.toThrow(
        "Proyek tidak ditemukan.",
      );
    });

    it("throws 'Proyek tidak ditemukan' when data is null", async () => {
      mockQuery.mockResolvedValue({ data: null });
      await expect(fetchProcurementById(SERVER, ID)).rejects.toThrow(
        "Proyek tidak ditemukan.",
      );
    });
  });

  // ── createProcurement ──

  describe("createProcurement", () => {
    const INPUT = { name: "New Project", budget: 500000 };

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("throws when serverUrl is empty", async () => {
      await expect(createProcurement("", INPUT)).rejects.toThrow(
        "URL Server wajib diisi.",
      );
    });

    it("returns procurement from syncMutation on success", async () => {
      const created = { id: "p1", code: "PRC-001", name: "New Project", budget: 500000, status: "Draft", priority: "Medium" };
      mockSyncMutation.mockResolvedValue({ data: { createProcurement: created } });

      const result = await createProcurement(SERVER, INPUT);
      expect(result).toEqual(created);
      expect(mockSyncMutation).toHaveBeenCalledWith(
        "CREATE_PROCUREMENT_MUTATION_MOCK",
        { input: INPUT },
        "procurement",
        "create",
        SERVER,
      );
    });

    it("falls back to Apollo mutate when syncMutation returns no data", async () => {
      mockSyncMutation.mockResolvedValue({ data: null });
      const created = { id: "p2", code: "PRC-002", name: "New Project", budget: 500000, status: "Draft", priority: "Medium" };
      mockMutate.mockResolvedValue({ data: { createProcurement: created } });

      const result = await createProcurement(SERVER, INPUT);
      expect(result).toEqual(created);
      expect(mockMutate).toHaveBeenCalled();
    });

    it("throws 'Gagal membuat proyek' when Apollo returns no data", async () => {
      mockSyncMutation.mockResolvedValue({ data: null });
      mockMutate.mockResolvedValue({ data: { createProcurement: null } });

      await expect(createProcurement(SERVER, INPUT)).rejects.toThrow(
        "Gagal membuat proyek.",
      );
    });

    it("normalizes error when Apollo mutate fails", async () => {
      mockSyncMutation.mockResolvedValue({ data: null });
      mockMutate.mockRejectedValue(new Error("Failed to fetch"));

      await expect(createProcurement(SERVER, INPUT)).rejects.toThrow(
        "Tidak dapat terhubung ke server",
      );
    });
  });

  // ── updateProcurement ──

  describe("updateProcurement", () => {
    const ID = "p1";
    const INPUT = { name: "Updated" };

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("throws when serverUrl is empty", async () => {
      await expect(updateProcurement("", ID, INPUT)).rejects.toThrow(
        "URL Server dan ID Proyek wajib diisi.",
      );
    });

    it("throws when id is empty", async () => {
      await expect(updateProcurement(SERVER, "", INPUT)).rejects.toThrow(
        "URL Server dan ID Proyek wajib diisi.",
      );
    });

    it("returns procurement from syncMutation on success", async () => {
      const updated = { id: ID, code: "PRC-001", name: "Updated", budget: 500000, status: "Active", priority: "Medium" };
      mockSyncMutation.mockResolvedValue({ data: { updateProcurement: updated } });

      const result = await updateProcurement(SERVER, ID, INPUT);
      expect(result).toEqual(updated);
      expect(mockSyncMutation).toHaveBeenCalledWith(
        "UPDATE_PROCUREMENT_MUTATION_MOCK",
        { id: ID, input: INPUT },
        "procurement",
        "update",
        SERVER,
      );
    });

    it("falls back to Apollo mutate when syncMutation returns no data", async () => {
      mockSyncMutation.mockResolvedValue({ data: null });
      const updated = { id: ID, code: "PRC-001", name: "Updated", budget: 500000, status: "Active", priority: "Medium" };
      mockMutate.mockResolvedValue({ data: { updateProcurement: updated } });

      const result = await updateProcurement(SERVER, ID, INPUT);
      expect(result).toEqual(updated);
      expect(mockMutate).toHaveBeenCalled();
    });

    it("throws 'Gagal memperbarui proyek' when Apollo returns no data", async () => {
      mockSyncMutation.mockResolvedValue({ data: null });
      mockMutate.mockResolvedValue({ data: { updateProcurement: null } });

      await expect(updateProcurement(SERVER, ID, INPUT)).rejects.toThrow(
        "Gagal memperbarui proyek.",
      );
    });
  });
});

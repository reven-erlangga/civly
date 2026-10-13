import { beforeAll, afterAll, describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchCompanies,
  fetchCompanyById,
  createCompany,
  updateCompany,
  deleteCompanyRemote,
} from "./company-repository.service";
import type { ApolloClient } from "@apollo/client/core";

// ── Hoisted mocks ──
const {
  mockQuery,
  mockMutate,
  mockGetApolloClient,
  mockFormatGraphqlUrl,
  mockGetDeviceHeaders,
  mockSyncMutation,
  mockEnqueueAndSync,
  mockInvoke,
} = vi.hoisted(() => ({
  mockQuery: vi.fn(),
  mockMutate: vi.fn(),
  mockGetApolloClient: vi.fn(() => ({ query: mockQuery, mutate: mockMutate })),
  mockFormatGraphqlUrl: vi.fn((url: string) => url + "/graphql"),
  mockGetDeviceHeaders: vi.fn(() => Promise.resolve({ "device-id": "test-device" })),
  mockSyncMutation: vi.fn(),
  mockEnqueueAndSync: vi.fn(),
  mockInvoke: vi.fn(),
}));

// Mock external dependencies
vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: any[]) => mockInvoke(...args),
}));

vi.mock("@shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: mockGetApolloClient,
}));

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
  getDeviceHeaders: () => mockGetDeviceHeaders(),
  syncMutation: (...args: any[]) => mockSyncMutation(...args),
  registerSyncMutation: vi.fn(),
  enqueueAndSync: (...args: any[]) => mockEnqueueAndSync(...args),
}));

import { getApolloClient } from "@shared/graphql/apollo-client.graphql";

// The service routes to a localStorage fallback when Tauri IPC is absent.
// These tests exercise the Tauri path (mocked invoke), so mark the runtime as
// Tauri for the whole file.
beforeAll(() => {
  (window as any).__TAURI_INTERNALS__ = { transformCallback: () => {} };
});
afterAll(() => {
  delete (window as any).__TAURI_INTERNALS__;
});

describe("fetchCompanies", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue([]);
  });

  it("returns empty array when local DB has no rows and serverUrl is empty", async () => {
    const result = await fetchCompanies("");
    expect(result).toEqual([]);
    expect(mockInvoke).toHaveBeenCalledWith("list_companies");
  });

  it("returns local data without hitting the backend when serverUrl is empty", async () => {
    const localFull = {
      company: { id: "1", name: "Local Corp", code: "LC" },
      contacts: [{ id: "c1", type: "Email", value: "a@b.com" }],
      locations: [],
    };
    mockInvoke.mockResolvedValue([localFull]);

    const result = await fetchCompanies("");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("1");
    expect(result[0].name).toBe("Local Corp");
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("fetches from backend, caches to local DB, and reloads merged data", async () => {
    const remote = [
      { id: "1", name: "Corp A", code: "A" },
      { id: "2", name: "Corp B", code: "B" },
    ];
    mockQuery.mockResolvedValue({ data: { companies: remote } });

    // After backend query, the service saves each company via invoke("save_company_sync")
    // then reloads from list_companies. Return the cached rows on reload.
    let saved = false;
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "save_company_sync") return undefined;
      if (cmd === "list_companies") {
        if (!saved) {
          saved = true;
          return [];
        }
        return [
          { company: { id: "1", name: "Corp A", code: "A" }, contacts: [], locations: [] },
          { company: { id: "2", name: "Corp B", code: "B" }, contacts: [], locations: [] },
        ];
      }
      return [];
    });

    const result = await fetchCompanies("http://localhost:8080");
    expect(result).toHaveLength(2);
    expect(result.map((c) => c.name)).toEqual(["Corp A", "Corp B"]);
    expect(mockFormatGraphqlUrl).toHaveBeenCalledWith("http://localhost:8080");
    expect(mockGetDeviceHeaders).toHaveBeenCalled();
    expect(mockQuery).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" }),
    );
  });

  it("uses network-only fetch policy", async () => {
    mockQuery.mockResolvedValue({ data: { companies: [] } });
    await fetchCompanies("http://localhost:8080");
    expect(mockQuery).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" }),
    );
  });

  it("falls back to local data when the backend is unreachable", async () => {
    const localFull = {
      company: { id: "1", name: "Local Corp", code: "LC" },
      contacts: [],
      locations: [],
    };
    mockInvoke.mockResolvedValue([localFull]);
    mockQuery.mockRejectedValue(new Error("Failed to fetch"));

    const result = await fetchCompanies("http://localhost:8080");
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Local Corp");
  });
});

describe("fetchCompanyById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(fetchCompanyById("", "1")).rejects.toThrow(
      "URL Server dan ID Perusahaan wajib diisi.",
    );
  });

  it("throws when id is empty", async () => {
    await expect(fetchCompanyById("http://localhost:8080", "")).rejects.toThrow(
      "URL Server dan ID Perusahaan wajib diisi.",
    );
  });

  it("returns company from query result", async () => {
    const mockCompany = { id: "1", name: "Corp A" };
    mockQuery.mockResolvedValue({ data: { company: mockCompany } });

    const result = await fetchCompanyById("http://localhost:8080", "1");
    expect(result).toEqual(mockCompany);
  });

  it("throws when company is not found", async () => {
    mockQuery.mockResolvedValue({ data: { company: null } });
    await expect(
      fetchCompanyById("http://localhost:8080", "nonexistent"),
    ).rejects.toThrow("Perusahaan tidak ditemukan.");
  });

  it("normalizes network errors", async () => {
    mockQuery.mockRejectedValue(new Error("Failed to fetch"));
    await expect(fetchCompanyById("http://localhost:8080", "1")).rejects.toThrow(
      "Tidak dapat terhubung ke server",
    );
  });

  it("wraps non-Error thrown values", async () => {
    mockQuery.mockRejectedValue("string error");
    await expect(fetchCompanyById("http://localhost:8080", "1")).rejects.toThrow(
      "string error",
    );
  });
});

describe("createCompany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue({
      company: { id: "1", name: "New Corp", code: null },
      contacts: [],
      locations: [],
    });
  });

  it("saves locally and returns the company when serverUrl is empty (offline)", async () => {
    const result = await createCompany("", { name: "New Corp" });
    expect(result.id).toBe("1");
    expect(result.name).toBe("New Corp");
    expect(mockInvoke).toHaveBeenCalledWith(
      "create_company",
      expect.objectContaining({ payload: expect.objectContaining({ name: "New Corp" }) }),
    );
    expect(mockSyncMutation).not.toHaveBeenCalled();
  });

  it("saves locally and queues backend sync when online", async () => {
    mockSyncMutation.mockResolvedValue({ success: true, data: { createCompany: { id: "1", name: "New Corp" } } });

    const result = await createCompany("http://localhost:8080", { name: "New Corp" });
    expect(result.id).toBe("1");
    expect(mockSyncMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ data: expect.objectContaining({ name: "New Corp" }) }),
      "company",
      "create",
      "http://localhost:8080",
    );

    // Reconcile: backend real-id copy is cached, then temp row is deleted
    await vi.waitFor(() => {
      expect(mockInvoke).toHaveBeenCalledWith(
        "save_company_sync",
        expect.objectContaining({ company: expect.objectContaining({ company: expect.objectContaining({ id: "1" }) }) }),
      );
    });
    await vi.waitFor(() => {
      const deleteCall = mockInvoke.mock.calls.find((c: any[]) => c[0] === "delete_company");
      expect(deleteCall).toBeDefined();
    });
  });

  it("does not reconcile when sync returns no createCompany (offline queue only)", async () => {
    mockSyncMutation.mockResolvedValue({ success: true });

    await createCompany("http://localhost:8080", { name: "New Corp" });
    await new Promise((r) => setTimeout(r, 10));
    const deleteCall = mockInvoke.mock.calls.find((c: any[]) => c[0] === "delete_company");
    expect(deleteCall).toBeUndefined();
  });

  it("throws when the local save fails, including the cause", async () => {
    mockInvoke.mockRejectedValue(new Error("local db down"));
    await expect(createCompany("", { name: "New Corp" })).rejects.toThrow(
      "Gagal menyimpan ke penyimpanan lokal: local db down",
    );
  });
});

describe("updateCompany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue(undefined);
  });

  it("updates locally and returns the company when serverUrl is empty (offline)", async () => {
    mockInvoke.mockResolvedValueOnce(undefined); // update_company
    mockInvoke.mockResolvedValueOnce({
      company: { id: "1", name: "Updated Corp", code: null },
      contacts: [],
      locations: [],
    }); // get_company
    const result = await updateCompany("", "1", { name: "Updated Corp" });
    expect(result.id).toBe("1");
    expect(result.name).toBe("Updated Corp");
    expect(mockInvoke).toHaveBeenCalledWith(
      "update_company",
      { id: "1", payload: { name: "Updated Corp" } },
    );
    expect(mockSyncMutation).not.toHaveBeenCalled();
  });

  it("queues backend sync when online", async () => {
    mockSyncMutation.mockResolvedValue({ data: { updateCompany: { id: "1", name: "Updated Corp" } } });

    await updateCompany("http://localhost:8080", "1", { name: "Updated Corp" });
    expect(mockSyncMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: "1" }),
      "company",
      "update",
      "http://localhost:8080",
    );
  });
});

describe("deleteCompanyRemote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue(undefined);
  });

  it("deletes locally and returns true when serverUrl is empty (offline)", async () => {
    const result = await deleteCompanyRemote("", "1");
    expect(result).toBe(true);
    expect(mockInvoke).toHaveBeenCalledWith("delete_company", { id: "1" });
    expect(mockEnqueueAndSync).not.toHaveBeenCalled();
  });

  it("queues delete to backend when online", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);
    const result = await deleteCompanyRemote("http://localhost:8080", "1");
    expect(result).toBe(true);
    expect(mockEnqueueAndSync).toHaveBeenCalledWith("company", "delete", { id: "1" }, "http://localhost:8080");
  });
});

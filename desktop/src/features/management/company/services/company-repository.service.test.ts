import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchCompanies,
  fetchCompanyById,
  createCompany,
  updateCompany,
  deleteCompanyRemote,
} from "./company-repository.service";
import type { ApolloClient } from "@apollo/client/core";

// Mock external dependencies
vi.mock("@shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: vi.fn(),
}));

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: vi.fn((url: string) => url + "/graphql"),
  getDeviceHeaders: vi.fn(() => Promise.resolve({ "device-id": "test-device" })),
  syncMutation: vi.fn(),
  registerSyncMutation: vi.fn(),
  enqueueAndSync: vi.fn(),
}));

import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders } from "@shared/utils/sync.util";

describe("normalizeError (internal helper)", () => {
  // We test normalizeError indirectly through the functions that use it
  // Since it's not exported, we test via fetchCompanies with mocked client that throws

  it("handles Failed to fetch network error", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("Failed to fetch")),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchCompanies("http://localhost:8080")).rejects.toThrow(
      "Tidak dapat terhubung ke server",
    );
  });

  it("handles NetworkError (case insensitive)", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("NetworkError")),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchCompanies("http://localhost:8080")).rejects.toThrow(
      "Tidak dapat terhubung ke server",
    );
  });

  it("handles network error phrase", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("some network error happened")),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchCompanies("http://localhost:8080")).rejects.toThrow(
      "Tidak dapat terhubung ke server",
    );
  });

  it("handles load error phrase", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("load error while fetching")),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchCompanies("http://localhost:8080")).rejects.toThrow(
      "Tidak dapat terhubung ke server",
    );
  });

  it("passes through generic errors unchanged", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("GraphQL error: field not found")),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchCompanies("http://localhost:8080")).rejects.toThrow(
      "GraphQL error: field not found",
    );
  });

  it("handles non-Error thrown values", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue("string error"),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchCompanies("http://localhost:8080")).rejects.toThrow(
      "string error",
    );
  });

  it("handles null thrown values", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(null),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchCompanies("http://localhost:8080")).rejects.toThrow(
      "null",
    );
  });
});

describe("fetchCompanies", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchCompanies("");
    expect(result).toEqual([]);
  });

  it("returns companies from query result", async () => {
    const mockCompanies = [
      { id: "1", name: "Corp A" },
      { id: "2", name: "Corp B" },
    ];
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { companies: mockCompanies },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchCompanies("http://localhost:8080");
    expect(result).toEqual(mockCompanies);
    expect(formatGraphqlUrl).toHaveBeenCalledWith("http://localhost:8080");
    expect(getDeviceHeaders).toHaveBeenCalled();
  });

  it("returns empty array when data is undefined", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: undefined }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchCompanies("http://localhost:8080");
    expect(result).toEqual([]);
  });

  it("uses network-only fetch policy", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { companies: [] } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchCompanies("http://localhost:8080");
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" }),
    );
  });
});

describe("fetchCompanyById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(fetchCompanyById("", "1")).rejects.toThrow(
      "URL Server dan ID Perusahaan wajib diisi",
    );
  });

  it("throws when id is empty", async () => {
    await expect(fetchCompanyById("http://localhost:8080", "")).rejects.toThrow(
      "URL Server dan ID Perusahaan wajib diisi",
    );
  });

  it("returns company from query result", async () => {
    const mockCompany = { id: "1", name: "Corp A" };
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { company: mockCompany },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchCompanyById("http://localhost:8080", "1");
    expect(result).toEqual(mockCompany);
  });

  it("throws when company is not found", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { company: null },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      fetchCompanyById("http://localhost:8080", "nonexistent"),
    ).rejects.toThrow("Perusahaan tidak ditemukan.");
  });
});

describe("createCompany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(
      createCompany("", { name: "New Corp" }),
    ).rejects.toThrow("URL Server wajib diisi");
  });

  it("returns created company from mutation", async () => {
    const mockCompany = { id: "1", name: "New Corp" };
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { createCompany: mockCompany },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await createCompany("http://localhost:8080", {
      name: "New Corp",
    });
    expect(result).toEqual(mockCompany);
  });

  it("throws when createCompany returns no data", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { createCompany: null },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      createCompany("http://localhost:8080", { name: "New Corp" }),
    ).rejects.toThrow("Gagal membuat profil perusahaan.");
  });
});

describe("updateCompany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(
      updateCompany("", "1", { name: "Updated" }),
    ).rejects.toThrow("URL Server dan ID Perusahaan wajib diisi");
  });

  it("throws when id is empty", async () => {
    await expect(
      updateCompany("http://localhost:8080", "", { name: "Updated" }),
    ).rejects.toThrow("URL Server dan ID Perusahaan wajib diisi");
  });

  it("returns updated company from mutation", async () => {
    const mockCompany = { id: "1", name: "Updated Corp" };
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { updateCompany: mockCompany },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await updateCompany("http://localhost:8080", "1", {
      name: "Updated Corp",
    });
    expect(result).toEqual(mockCompany);
  });

  it("throws when updateCompany returns no data", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { updateCompany: null },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      updateCompany("http://localhost:8080", "1", { name: "Updated" }),
    ).rejects.toThrow("Gagal memperbarui profil perusahaan.");
  });
});

describe("deleteCompanyRemote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(deleteCompanyRemote("", "1")).rejects.toThrow(
      "URL Server dan ID Perusahaan wajib diisi",
    );
  });

  it("throws when id is empty", async () => {
    await expect(
      deleteCompanyRemote("http://localhost:8080", ""),
    ).rejects.toThrow("URL Server dan ID Perusahaan wajib diisi");
  });

  it("returns true when deletion succeeds", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { deleteCompany: true },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteCompanyRemote("http://localhost:8080", "1");
    expect(result).toBe(true);
  });

  it("returns false when deletion returns false", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { deleteCompany: false },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteCompanyRemote("http://localhost:8080", "1");
    expect(result).toBe(false);
  });

  it("throws when deleteCompany data is null", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { deleteCompany: null },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      deleteCompanyRemote("http://localhost:8080", "1"),
    ).rejects.toThrow("Gagal menghapus perusahaan.");
  });

  it("throws when deleteCompany data is undefined", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { deleteCompany: undefined },
      }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      deleteCompanyRemote("http://localhost:8080", "1"),
    ).rejects.toThrow("Gagal menghapus perusahaan.");
  });
});

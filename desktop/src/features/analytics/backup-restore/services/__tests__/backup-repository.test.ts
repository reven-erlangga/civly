import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockQuery, mockMutate, mockGetApolloClient, mockFormatGraphqlUrl, mockGetDeviceHeaders } =
  vi.hoisted(() => ({
    mockQuery: vi.fn(),
    mockMutate: vi.fn(),
    mockGetApolloClient: vi.fn((..._: any[]) => ({ query: mockQuery, mutate: mockMutate })),
    mockFormatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
    mockGetDeviceHeaders: vi.fn(() => Promise.resolve({ "X-Device": "test" })),
  }));

vi.mock("../../../../shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: (...args: any[]) => mockGetApolloClient(args[0], args[1]),
}));

vi.mock("../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
  getDeviceHeaders: () => mockGetDeviceHeaders(),
}));

import { fetchBackups, triggerBackup, restoreBackup } from "../backup-repository.service";

// normalizeError is internal (unexported). We exercise every branch via fetchBackups/triggerBackup/restoreBackup.
describe("normalizeError (internal, exercised via service functions)", () => {
  beforeEach(() => vi.clearAllMocks());

  it('translates "failed to fetch" to Indonesian network error via fetchBackups', async () => {
    mockQuery.mockRejectedValue(new Error("failed to fetch"));
    await expect(fetchBackups("http://server:8000")).rejects.toThrow(
      "Tidak dapat terhubung ke server"
    );
  });

  it('translates "Failed to fetch" (mixed case) to Indonesian via fetchBackups', async () => {
    mockQuery.mockRejectedValue(new Error("Failed to fetch"));
    await expect(fetchBackups("http://server:8000")).rejects.toThrow(
      "Tidak dapat terhubung ke server"
    );
  });

  it('translates "networkerror" (no space) to Indonesian via fetchBackups', async () => {
    mockQuery.mockRejectedValue(new Error("networkerror"));
    await expect(fetchBackups("http://server:8000")).rejects.toThrow(
      "Tidak dapat terhubung ke server"
    );
  });

  it('translates "network error" (with space) to Indonesian via fetchBackups', async () => {
    mockQuery.mockRejectedValue(new Error("network error"));
    await expect(fetchBackups("http://server:8000")).rejects.toThrow(
      "Tidak dapat terhubung ke server"
    );
  });

  it('translates "load error" to Indonesian via fetchBackups', async () => {
    mockQuery.mockRejectedValue(new Error("load error"));
    await expect(fetchBackups("http://server:8000")).rejects.toThrow(
      "Tidak dapat terhubung ke server"
    );
  });

  it('translates "NetworkError" via triggerBackup', async () => {
    mockMutate.mockRejectedValue(new Error("NetworkError"));
    await expect(triggerBackup("http://server:8000")).rejects.toThrow(
      "Tidak dapat terhubung ke server"
    );
  });

  it('translates "load error" via restoreBackup', async () => {
    mockMutate.mockRejectedValue(new Error("load error"));
    await expect(restoreBackup("http://server:8000", "b-1")).rejects.toThrow(
      "Tidak dapat terhubung ke server"
    );
  });

  it("passes through non-network errors unchanged", async () => {
    mockQuery.mockRejectedValue(new Error("GraphQL error: field not found"));
    await expect(fetchBackups("http://server:8000")).rejects.toThrow("GraphQL error: field not found");
  });

  it("wraps non-Error thrown values in new Error via String()", async () => {
    mockQuery.mockRejectedValue("string error");
    await expect(fetchBackups("http://server:8000")).rejects.toThrow("string error");
  });

  it("includes endpoint URL in the Indonesian error message", async () => {
    mockQuery.mockRejectedValue(new Error("Failed to fetch"));
    await expect(fetchBackups("http://myserver:4000")).rejects.toThrow(
      "http://myserver:4000/graphql"
    );
  });

  it('returns exact full Indonesian message for "Failed to fetch"', async () => {
    mockQuery.mockRejectedValue(new Error("Failed to fetch"));
    await expect(fetchBackups("http://server:8000")).rejects.toMatchObject({
      message:
        "Tidak dapat terhubung ke server (http://server:8000/graphql). Pastikan server backend sudah berjalan.",
    });
  });

  it('translates "networkerror" (no space) to Indonesian via triggerBackup', async () => {
    mockMutate.mockRejectedValue(new Error("networkerror"));
    await expect(triggerBackup("http://server:8000")).rejects.toThrow(
      "Tidak dapat terhubung ke server",
    );
  });

  it('translates "network error" (with space) to Indonesian via restoreBackup', async () => {
    mockMutate.mockRejectedValue(new Error("network error"));
    await expect(restoreBackup("http://server:8000", "b-1")).rejects.toThrow(
      "Tidak dapat terhubung ke server",
    );
  });
});

describe("fetchBackups", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchBackups("");
    expect(result).toEqual([]);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("returns backups on successful query", async () => {
    const backups = [
      { id: "b1", filename: "backup_2026-01-01.zip", filePath: "/backups/", fileSize: 1024, status: "success", meta: {}, createdAt: "2026-01-01", restoredAt: null },
    ];
    mockQuery.mockResolvedValue({ data: { backups } });
    const result = await fetchBackups("http://server:8000");
    expect(result).toEqual(backups);
    expect(mockGetApolloClient).toHaveBeenCalledWith("http://server:8000/graphql", { "X-Device": "test" });
  });

  it("returns empty array when backups is null", async () => {
    mockQuery.mockResolvedValue({ data: { backups: null } });
    const result = await fetchBackups("http://server:8000");
    expect(result).toEqual([]);
  });

  it("calls query with network-only fetchPolicy", async () => {
    mockQuery.mockResolvedValue({ data: { backups: [] } });
    await fetchBackups("http://server:8000");
    expect(mockQuery).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" })
    );
  });
});

describe("triggerBackup", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws when serverUrl is empty", async () => {
    await expect(triggerBackup("")).rejects.toThrow("URL Server wajib diisi.");
  });

  it("returns backup on successful mutation", async () => {
    const backup = { id: "b1", filename: "backup.zip", filePath: "/", fileSize: 2048, status: "success", meta: {}, createdAt: "2026-01-01", restoredAt: null };
    mockMutate.mockResolvedValue({ data: { triggerBackup: backup } });
    const result = await triggerBackup("http://server:8000");
    expect(result).toEqual(backup);
  });

  it("throws when data is null", async () => {
    mockMutate.mockResolvedValue({ data: { triggerBackup: null } });
    await expect(triggerBackup("http://server:8000")).rejects.toThrow("Gagal membuat backup.");
  });

  it("throws network errors with Indonesian message", async () => {
    mockMutate.mockRejectedValue(new Error("NetworkError"));
    await expect(triggerBackup("http://server:8000")).rejects.toThrow(
      "Tidak dapat terhubung ke server"
    );
  });
});

describe("restoreBackup", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws when serverUrl is empty", async () => {
    await expect(restoreBackup("", "id-1")).rejects.toThrow("URL Server dan ID backup wajib diisi.");
  });

  it("throws when id is empty", async () => {
    await expect(restoreBackup("http://server:8000", "")).rejects.toThrow("URL Server dan ID backup wajib diisi.");
  });

  it("returns true on successful restore", async () => {
    mockMutate.mockResolvedValue({ data: { restoreBackup: true } });
    const result = await restoreBackup("http://server:8000", "b-1");
    expect(result).toBe(true);
  });

  it("throws when restoreBackup data is null", async () => {
    mockMutate.mockResolvedValue({ data: { restoreBackup: null } });
    await expect(restoreBackup("http://server:8000", "b-1")).rejects.toThrow("Gagal melakukan restore.");
  });

  it("throws when restoreBackup data is undefined", async () => {
    mockMutate.mockResolvedValue({ data: {} });
    await expect(restoreBackup("http://server:8000", "b-1")).rejects.toThrow("Gagal melakukan restore.");
  });

  it("throws network errors with Indonesian message", async () => {
    mockMutate.mockRejectedValue(new Error("load error"));
    await expect(restoreBackup("http://server:8000", "b-1")).rejects.toThrow(
      "Tidak dapat terhubung ke server"
    );
  });
});

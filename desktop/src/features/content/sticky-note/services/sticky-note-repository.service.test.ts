import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ApolloClient } from "@apollo/client/core";

// Mock external dependencies
vi.mock("../../../../shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: vi.fn(),
}));

const mockSyncMutation = vi.hoisted(() => vi.fn());
const mockEnqueueAndSync = vi.hoisted(() => vi.fn());

vi.mock("../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: vi.fn((url: string) => url + "/graphql"),
  getDeviceHeaders: vi.fn(() => Promise.resolve({ "device-id": "test-device", "X-Fingerprint": "fp-test" })),
  syncMutation: (...args: any[]) => mockSyncMutation(...args),
  registerSyncMutation: vi.fn(),
  enqueueAndSync: (...args: any[]) => mockEnqueueAndSync(...args),
}));

import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import {
  fetchStickyNotes,
  createStickyNote,
  updateStickyNote,
  deleteStickyNote,
  deleteAllStickyNotes,
} from "./sticky-note-repository.service";

function makeStickyNote(overrides = {}) {
  return {
    id: "1",
    pcFingerprint: "fp-test",
    title: "Test Note",
    content: "Test content",
    color: "#ffeef8",
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("fetchStickyNotes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchStickyNotes("");
    expect(result).toEqual([]);
  });

  it("returns sticky notes from query result", async () => {
    const mockNotes = [makeStickyNote()];
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { listAllStickyNotes: mockNotes },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchStickyNotes("http://localhost:8000");
    expect(result).toEqual(mockNotes);
  });

  it("returns empty array when data is undefined", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: undefined }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchStickyNotes("http://localhost:8000");
    expect(result).toEqual([]);
  });

  it("returns empty array when listAllStickyNotes is missing", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: {} }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchStickyNotes("http://localhost:8000");
    expect(result).toEqual([]);
  });

  it("uses network-only fetch policy", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { listAllStickyNotes: [] } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchStickyNotes("http://localhost:8000");
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" }),
    );
  });

  it("re-throws errors", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("GraphQL error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchStickyNotes("http://localhost:8000")).rejects.toThrow("GraphQL error");
  });

  it("handles non-Error thrown values", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue("string error"),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchStickyNotes("http://localhost:8000")).rejects.toThrow("string error");
  });
});

describe("createStickyNote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(createStickyNote("", { title: "Note", content: "Content" })).rejects.toThrow(
      "URL Server wajib diisi.",
    );
  });

  it("returns created note from syncMutation on success", async () => {
    const createdNote = makeStickyNote();
    mockSyncMutation.mockResolvedValue({ data: { createStickyNote: createdNote } });

    const result = await createStickyNote("http://localhost:8000", {
      title: "Note",
      content: "Content",
    });

    expect(result).toEqual(createdNote);
    expect(mockSyncMutation).toHaveBeenCalled();
  });

  it("falls back to Apollo mutation when syncMutation returns no data", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const createdNote = makeStickyNote();
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { createStickyNote: createdNote },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await createStickyNote("http://localhost:8000", {
      title: "Note",
      content: "Content",
    });

    expect(result).toEqual(createdNote);
    expect(mockClient.mutate).toHaveBeenCalled();
  });

  it("throws when Apollo mutation returns no data", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { createStickyNote: null },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      createStickyNote("http://localhost:8000", { title: "Note", content: "Content" }),
    ).rejects.toThrow("Gagal membuat catatan tempel.");
  });

  it("re-throws Apollo mutation errors", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("Network error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      createStickyNote("http://localhost:8000", { title: "Note", content: "Content" }),
    ).rejects.toThrow("Network error");
  });
});

describe("updateStickyNote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(updateStickyNote("", { id: "1", title: "Updated" })).rejects.toThrow(
      "URL Server dan ID Catatan wajib diisi.",
    );
  });

  it("throws when id is empty", async () => {
    await expect(updateStickyNote("http://localhost:8000", { id: "", title: "Updated" })).rejects.toThrow(
      "URL Server dan ID Catatan wajib diisi.",
    );
  });

  it("returns updated note from syncMutation on success", async () => {
    const updatedNote = makeStickyNote({ title: "Updated" });
    mockSyncMutation.mockResolvedValue({ data: { updateStickyNote: updatedNote } });

    const result = await updateStickyNote("http://localhost:8000", { id: "1", title: "Updated" });
    expect(result).toEqual(updatedNote);
  });

  it("falls back to Apollo mutation when syncMutation returns no data", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const updatedNote = makeStickyNote({ title: "Updated" });
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { updateStickyNote: updatedNote },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await updateStickyNote("http://localhost:8000", { id: "1", title: "Updated" });
    expect(result).toEqual(updatedNote);
  });

  it("throws when Apollo mutation returns no data", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { updateStickyNote: null },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      updateStickyNote("http://localhost:8000", { id: "1", title: "Updated" }),
    ).rejects.toThrow("Gagal memperbarui catatan tempel.");
  });
});

describe("deleteStickyNote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(deleteStickyNote("", "1")).rejects.toThrow(
      "URL Server dan ID Catatan wajib diisi.",
    );
  });

  it("throws when id is empty", async () => {
    await expect(deleteStickyNote("http://localhost:8000", "")).rejects.toThrow(
      "URL Server dan ID Catatan wajib diisi.",
    );
  });

  it("enqueues delete locally and returns true from Apollo mutation", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { deleteStickyNote: true },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteStickyNote("http://localhost:8000", "1");
    expect(result).toBe(true);
    expect(mockEnqueueAndSync).toHaveBeenCalledWith("sticky_note", "delete", { id: "1" }, "http://localhost:8000");
  });

  it("returns true even when Apollo mutation fails (best-effort)", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);

    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("Server offline")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteStickyNote("http://localhost:8000", "1");
    expect(result).toBe(true);
  });

  it("returns true when Apollo mutation returns null data (best-effort)", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({ data: { deleteStickyNote: null } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteStickyNote("http://localhost:8000", "1");
    expect(result).toBe(true);
  });
});

describe("deleteAllStickyNotes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(deleteAllStickyNotes("")).rejects.toThrow(
      "URL Server wajib diisi.",
    );
  });

  it("enqueues deleteAll locally and returns true from Apollo mutation", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { deleteAllStickyNotes: true },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteAllStickyNotes("http://localhost:8000");
    expect(result).toBe(true);
    expect(mockEnqueueAndSync).toHaveBeenCalledWith("sticky_note", "deleteAll", {}, "http://localhost:8000");
  });

  it("returns true even when Apollo mutation fails (best-effort)", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);

    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("Server offline")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteAllStickyNotes("http://localhost:8000");
    expect(result).toBe(true);
  });

  it("returns true when Apollo mutation returns null data (best-effort)", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({ data: { deleteAllStickyNotes: null } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteAllStickyNotes("http://localhost:8000");
    expect(result).toBe(true);
  });
});

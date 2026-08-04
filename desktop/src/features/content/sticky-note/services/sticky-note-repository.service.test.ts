import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock external dependencies
vi.mock("@shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: vi.fn(),
}));

const mockSyncMutation = vi.hoisted(() => vi.fn());
const mockEnqueueAndSync = vi.hoisted(() => vi.fn());
const mockInvoke = vi.hoisted(() => vi.fn());

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: any[]) => mockInvoke(...args),
}));

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: vi.fn((url: string) => url + "/graphql"),
  getDeviceHeaders: vi.fn(() => Promise.resolve({ "device-id": "test-device", "X-Fingerprint": "fp-test" })),
  getDeviceFingerprint: vi.fn(() => Promise.resolve("fp-test")),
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

// Raw row shape returned by the local SQLite layer (snake_case, read by mapLocalNote)
function makeLocalNoteRow(overrides = {}) {
  return {
    id: "local-1",
    pc_fingerprint: "fp-test",
    title: "Test Note",
    content: "Test content",
    color: "#ffeef8",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
    is_store: 0,
    ...overrides,
  };
}

describe("fetchStickyNotes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Local DB returns no rows by default
    mockInvoke.mockResolvedValue([]);
  });

  it("returns local notes when serverUrl is empty (offline)", async () => {
    mockInvoke.mockResolvedValue([makeLocalNoteRow()]);
    const result = await fetchStickyNotes("");
    expect(result).toEqual([makeStickyNote({ id: "local-1", isStore: false })]);
    expect(mockInvoke).toHaveBeenCalledWith("list_sticky_notes", { fingerprint: "fp-test" });
  });

  it("returns sticky notes from query result merged with local", async () => {
    const mockNotes = [makeStickyNote()];
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { listAllStickyNotes: mockNotes },
      }),
    } as any;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchStickyNotes("http://localhost:8080");
    expect(result).toEqual(mockNotes);
  });

  it("returns empty array when data is undefined", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: undefined }),
    } as any;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchStickyNotes("http://localhost:8080");
    expect(result).toEqual([]);
  });

  it("returns empty array when listAllStickyNotes is missing", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: {} }),
    } as any;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchStickyNotes("http://localhost:8080");
    expect(result).toEqual([]);
  });

  it("uses network-only fetch policy", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { listAllStickyNotes: [] } }),
    } as any;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchStickyNotes("http://localhost:8080");
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" }),
    );
  });

  it("keeps pending local notes (not yet stored) alongside backend notes", async () => {
    mockInvoke.mockResolvedValue([
      makeLocalNoteRow({ id: "pending-1", is_store: 0 }),
    ]);
    const backendNotes = [makeStickyNote({ id: "b-1" })];
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { listAllStickyNotes: backendNotes },
      }),
    } as any;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchStickyNotes("http://localhost:8080");
    const ids = result.map((n) => n.id);
    expect(ids).toContain("b-1");
    expect(ids).toContain("pending-1");
  });

  it("garbage-collects stale stored temp rows that synced via the offline queue", async () => {
    mockInvoke.mockResolvedValue([
      makeLocalNoteRow({ id: "temp-9", is_store: 1 }),
    ]);
    const backendNotes = [makeStickyNote({ id: "b-1" })];
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { listAllStickyNotes: backendNotes },
      }),
    } as any;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchStickyNotes("http://localhost:8080");
    // stale stored temp row is deleted (best-effort)
    const deleteCall = mockInvoke.mock.calls.find((c: any[]) => c[0] === "delete_sticky_note");
    expect(deleteCall?.[1]).toEqual({ id: "temp-9" });
  });

  it("falls back to local notes when the backend query fails (offline)", async () => {
    const localNote = makeStickyNote({ id: "local-1", isStore: false });
    mockInvoke.mockResolvedValue([makeLocalNoteRow()]);
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("GraphQL error")),
    } as any;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchStickyNotes("http://localhost:8080");
    expect(result).toEqual([localNote]);
  });
});

describe("createStickyNote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue(makeLocalNoteRow({ title: "Note", content: "Content" }));
  });

  it("saves locally and returns the note when serverUrl is empty (offline)", async () => {
    const result = await createStickyNote("", { title: "Note", content: "Content" });
    expect(result.title).toBe("Note");
    expect(mockInvoke).toHaveBeenCalledWith(
      "create_sticky_note",
      expect.objectContaining({ payload: expect.objectContaining({ title: "Note" }) }),
    );
    // No backend sync when offline
    expect(mockSyncMutation).not.toHaveBeenCalled();
  });

  it("saves locally and queues backend sync when online", async () => {
    mockSyncMutation.mockResolvedValue({ data: { createStickyNote: makeStickyNote() } });

    const result = await createStickyNote("http://localhost:8080", {
      title: "Note",
      content: "Content",
    });

    expect(result.title).toBe("Note");
    expect(mockSyncMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ input: expect.objectContaining({ title: "Note" }) }),
      "sticky_note",
      "create",
      "http://localhost:8080",
    );
  });

  it("returns an optimistic note even when local save fails", async () => {
    mockInvoke.mockRejectedValue(new Error("local db down"));
    const result = await createStickyNote("", { title: "Note", content: "Content" });
    expect(result.title).toBe("Note");
    expect(result.id).toMatch(/^temp-/);
  });

  it("reconciles temp-id row with the backend note after a successful sync", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { createStickyNote: makeStickyNote({ id: "real-1" }) },
    });

    await createStickyNote("http://localhost:8080", { title: "Note", content: "Content" });

    // Backend real-id copy is stored locally...
    await vi.waitFor(() => {
      expect(mockInvoke).toHaveBeenCalledWith("save_sticky_note_sync", { note: expect.objectContaining({ id: "real-1" }) });
    });
    // ...and the temp-id row is deleted so no duplicate lingers.
    await vi.waitFor(() => {
      const deleteCall = mockInvoke.mock.calls.find((c: any[]) => c[0] === "delete_sticky_note");
      expect(deleteCall).toBeDefined();
    });
  });

  it("does not reconcile when sync returns no createStickyNote (offline queue only)", async () => {
    mockSyncMutation.mockResolvedValue({ success: true });

    await createStickyNote("http://localhost:8080", { title: "Note", content: "Content" });
    await new Promise((r) => setTimeout(r, 10));
    const deleteCall = mockInvoke.mock.calls.find((c: any[]) => c[0] === "delete_sticky_note");
    expect(deleteCall).toBeUndefined();
  });
});

describe("updateStickyNote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue(undefined);
  });

  it("updates locally and returns the input when serverUrl is empty (offline)", async () => {
    const result = await updateStickyNote("", { id: "1", title: "Updated" });
    expect(result.id).toBe("1");
    expect(result.title).toBe("Updated");
    expect(mockInvoke).toHaveBeenCalledWith(
      "update_sticky_note",
      { id: "1", payload: { id: "1", title: "Updated" } },
    );
    expect(mockSyncMutation).not.toHaveBeenCalled();
  });

  it("queues backend sync when online", async () => {
    mockSyncMutation.mockResolvedValue({ data: { updateStickyNote: makeStickyNote({ title: "Updated" }) } });

    await updateStickyNote("http://localhost:8080", { id: "1", title: "Updated" });
    expect(mockSyncMutation).toHaveBeenCalledWith(
      expect.anything(),
      { input: { id: "1", title: "Updated" } },
      "sticky_note",
      "update",
      "http://localhost:8080",
    );
  });

  it("does not sync temp IDs that have not reached the backend yet", async () => {
    await updateStickyNote("http://localhost:8080", { id: "temp-abc", title: "Updated" });
    expect(mockSyncMutation).not.toHaveBeenCalled();
  });
});

describe("deleteStickyNote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue(undefined);
  });

  it("deletes locally and returns true when serverUrl is empty (offline)", async () => {
    const result = await deleteStickyNote("", "1");
    expect(result).toBe(true);
    expect(mockInvoke).toHaveBeenCalledWith("delete_sticky_note", { id: "1" });
    expect(mockEnqueueAndSync).not.toHaveBeenCalled();
  });

  it("queues delete to backend when online", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);
    const result = await deleteStickyNote("http://localhost:8080", "1");
    expect(result).toBe(true);
    expect(mockEnqueueAndSync).toHaveBeenCalledWith("sticky_note", "delete", { id: "1" }, "http://localhost:8080");
  });

  it("does not queue a temp-id note for backend delete", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);
    const result = await deleteStickyNote("http://localhost:8080", "temp-9");
    expect(result).toBe(true);
    expect(mockEnqueueAndSync).not.toHaveBeenCalled();
  });
});

describe("deleteAllStickyNotes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue(undefined);
  });

  it("deletes all locally and returns true when serverUrl is empty (offline)", async () => {
    const result = await deleteAllStickyNotes("");
    expect(result).toBe(true);
    expect(mockInvoke).toHaveBeenCalledWith("delete_all_sticky_notes", { fingerprint: "fp-test" });
    expect(mockEnqueueAndSync).not.toHaveBeenCalled();
  });

  it("queues deleteAll to backend when online", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);
    const result = await deleteAllStickyNotes("http://localhost:8080");
    expect(result).toBe(true);
    expect(mockEnqueueAndSync).toHaveBeenCalledWith("sticky_note", "deleteAll", {}, "http://localhost:8080");
  });
});

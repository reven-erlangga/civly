import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockDeleteStickyNoteRemote = vi.fn();
const mockDeleteAllStickyNotesRemote = vi.fn();
const mockStickyStateUpdate = vi.fn();

vi.mock("../services/delete-sticky-note.service", () => ({
  deleteStickyNoteRemote: (...args: any[]) => mockDeleteStickyNoteRemote(...args),
  deleteAllStickyNotesRemote: (...args: any[]) => mockDeleteAllStickyNotesRemote(...args),
}));
vi.mock("../../read/stores/sticky-note.stores", () => ({
  createStickyNoteStore: () => ({
    state: { update: mockStickyStateUpdate },
  }),
}));

import {
  removingIds,
  removingAll,
  removeNote,
  removeAllNotes,
  _resetRemoveStickyNoteStore,
} from "./remove-sticky-note.stores";

describe("RemoveStickyNoteStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetRemoveStickyNoteStore();
    mockStickyStateUpdate.mockImplementation((fn: (s: any) => any) => fn({ notes: [{ id: "n1" }, { id: "n2" }] }));
  });

  it("initializes with nothing being removed", () => {
    expect(get(removingIds)).toEqual([]);
    expect(get(removingAll)).toBe(false);
  });

  it("removeNote removes the note locally and syncs remote", async () => {
    mockDeleteStickyNoteRemote.mockResolvedValue(undefined);
    await removeNote("n1");
    expect(mockDeleteStickyNoteRemote).toHaveBeenCalledWith("n1");
    // optimistic local removal ran
    expect(mockStickyStateUpdate).toHaveBeenCalled();
    expect(get(removingIds)).toEqual([]);
  });

  it("removeNote ignores remote failures (local-first)", async () => {
    mockDeleteStickyNoteRemote.mockRejectedValue(new Error("offline"));
    await expect(removeNote("n1")).resolves.toBeUndefined();
    expect(get(removingIds)).toEqual([]);
  });

  it("removeAllNotes clears local notes and syncs remote", async () => {
    mockDeleteAllStickyNotesRemote.mockResolvedValue(undefined);
    await removeAllNotes();
    expect(mockDeleteAllStickyNotesRemote).toHaveBeenCalled();
    expect(get(removingAll)).toBe(false);
  });

  it("removeAllNotes ignores remote failures (local-first)", async () => {
    mockDeleteAllStickyNotesRemote.mockRejectedValue(new Error("offline"));
    await expect(removeAllNotes()).resolves.toBeUndefined();
    expect(get(removingAll)).toBe(false);
  });
});

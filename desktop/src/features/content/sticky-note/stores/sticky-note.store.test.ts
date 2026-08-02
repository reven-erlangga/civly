import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockFetchStickyNotes = vi.hoisted(() => vi.fn());
const mockCreateStickyNote = vi.hoisted(() => vi.fn());
const mockUpdateStickyNote = vi.hoisted(() => vi.fn());
const mockDeleteStickyNote = vi.hoisted(() => vi.fn());
const mockDeleteAllStickyNotes = vi.hoisted(() => vi.fn());

vi.mock("../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => `${url}/graphql`,
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
}));

vi.mock("../services/sticky-note-repository.service", () => ({
  fetchStickyNotes: (...args: any[]) => mockFetchStickyNotes(...args),
  createStickyNote: (...args: any[]) => mockCreateStickyNote(...args),
  updateStickyNote: (...args: any[]) => mockUpdateStickyNote(...args),
  deleteStickyNote: (...args: any[]) => mockDeleteStickyNote(...args),
  deleteAllStickyNotes: (...args: any[]) => mockDeleteAllStickyNotes(...args),
}));

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: { serverUrl: "http://test:8000" },
}));

import { createStickyNoteStore, _resetTestInstance } from "./sticky-note.stores";
import type { StickyNote } from "../types/sticky-note.type";
import { FormStatus } from "@shared/type/response.type";

function makeStickyNote(overrides: Partial<StickyNote> = {}): StickyNote {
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

describe("StickyNoteStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetTestInstance();
    // Reset the singleton by re-importing fresh (vitest doesn't truly reset module singleton;
    // we rely on the internal instance variable being nulled by fresh import per describe scope).
  });

  // Since we can't reset the singleton easily, each describe section gets its own store reference
  // and we test behaviors in relative isolation.

  describe("singleton", () => {
    it("returns the same instance on multiple calls", () => {
      const store1 = createStickyNoteStore();
      const store2 = createStickyNoteStore();
      expect(store1).toBe(store2);
    });
  });

  describe("initial state", () => {
    it("initializes notes as empty array", () => {
      const store = createStickyNoteStore();
      expect(get(store.notes)).toEqual([]);
    });

    it("initializes selectedNote as null", () => {
      const store = createStickyNoteStore();
      expect(get(store.selectedNote)).toBeNull();
    });

    it("initializes searchQuery as empty string", () => {
      const store = createStickyNoteStore();
      expect(get(store.searchQuery)).toBe("");
    });

    it("initializes showModal as false", () => {
      const store = createStickyNoteStore();
      expect(get(store.showModal)).toBe(false);
    });

    it("initializes isLoading as false", () => {
      const store = createStickyNoteStore();
      expect(get(store.isLoading)).toBe(false);
    });

    it("initializes status as idle", () => {
      const store = createStickyNoteStore();
      expect(get(store.status)).toBe(FormStatus.idle);
    });

    it("initializes message as empty string", () => {
      const store = createStickyNoteStore();
      expect(get(store.message)).toBe("");
    });
  });

  describe("setSearchQuery", () => {
    it("updates the search query", () => {
      const store = createStickyNoteStore();
      store.setSearchQuery("test");
      expect(get(store.searchQuery)).toBe("test");
    });

    it("updates to empty string", () => {
      const store = createStickyNoteStore();
      store.setSearchQuery("something");
      store.setSearchQuery("");
      expect(get(store.searchQuery)).toBe("");
    });
  });

  describe("openModal / closeModal", () => {
    it("openModal sets showModal and selectedNote with a note", () => {
      const store = createStickyNoteStore();
      const note = makeStickyNote();
      store.openModal(note);
      expect(get(store.showModal)).toBe(true);
      expect(get(store.selectedNote)).toEqual(note);
    });

    it("openModal without argument sets showModal and null selectedNote", () => {
      const store = createStickyNoteStore();
      store.openModal();
      expect(get(store.showModal)).toBe(true);
      expect(get(store.selectedNote)).toBeNull();
    });

    it("closeModal resets showModal and selectedNote", () => {
      const store = createStickyNoteStore();
      store.openModal(makeStickyNote());
      store.closeModal();
      expect(get(store.showModal)).toBe(false);
      expect(get(store.selectedNote)).toBeNull();
    });
  });

  describe("loadNotes", () => {
    it("sets loading state before fetch", async () => {
      const store = createStickyNoteStore();
      mockFetchStickyNotes.mockImplementation(() => new Promise(() => {})); // Never resolves
      store.loadNotes();
      expect(get(store.isLoading)).toBe(true);
      expect(get(store.status)).toBe(FormStatus.loading);
    });

    it("loads notes and updates state on success", async () => {
      const store = createStickyNoteStore();
      const notes = [makeStickyNote({ id: "1", title: "Note A" })];
      mockFetchStickyNotes.mockResolvedValue(notes);

      await store.loadNotes();

      expect(get(store.notes)).toHaveLength(1);
      expect(get(store.notes)[0].title).toBe("Note A");
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);
    });

    it("sets error state on failure", async () => {
      const store = createStickyNoteStore();
      mockFetchStickyNotes.mockRejectedValue(new Error("Failed to fetch"));

      await store.loadNotes();

      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Failed to fetch");
    });

    it("uses fallback message when error has no message", async () => {
      const store = createStickyNoteStore();
      mockFetchStickyNotes.mockRejectedValue({});

      await store.loadNotes();

      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Gagal memuat catatan tempel.");
    });

    it("uses serverUrl from uiState", async () => {
      const store = createStickyNoteStore();
      mockFetchStickyNotes.mockResolvedValue([]);
      await store.loadNotes();
      expect(mockFetchStickyNotes).toHaveBeenCalledWith("http://test:8000");
    });
  });

  describe("createNoteAndSync", () => {
    it("optimistically adds a temp note to the list", async () => {
      const store = createStickyNoteStore();
      mockCreateStickyNote.mockResolvedValue(makeStickyNote({ id: "server-id" }));

      const promise = store.createNoteAndSync("#ff0000");

      // Temp note should be added immediately
      expect(get(store.notes)).toHaveLength(1);
      expect(get(store.notes)[0].title).toBe("Catatan Baru");
      expect(get(store.notes)[0].color).toBe("#ff0000");

      await promise;

      // After sync, server data should replace temp
      expect(get(store.notes)).toHaveLength(1);
    });

    it("uses custom temp id when provided", async () => {
      const store = createStickyNoteStore();
      mockCreateStickyNote.mockResolvedValue(makeStickyNote({ id: "server-id" }));

      await store.createNoteAndSync("#ffeef8", "custom-temp-id");

      const notes = get(store.notes);
      expect(notes[0].id).toBe("custom-temp-id");
    });

    it("keeps temp note when sync fails", async () => {
      const store = createStickyNoteStore();
      mockCreateStickyNote.mockRejectedValue(new Error("Sync failed"));

      const result = await store.createNoteAndSync("#ffeef8");

      // Should still have the temp note
      expect(get(store.notes)).toHaveLength(1);
    });
  });

  describe("addNote", () => {
    it("appends note to the notes list", () => {
      const store = createStickyNoteStore();
      const note1 = makeStickyNote({ id: "1", title: "First" });
      const note2 = makeStickyNote({ id: "2", title: "Second" });

      store.addNote(note1);
      expect(get(store.notes)).toHaveLength(1);

      store.addNote(note2);
      expect(get(store.notes)).toHaveLength(2);
    });
  });

  describe("updateNote", () => {
    it("updates matching note by id", () => {
      const store = createStickyNoteStore();
      const original = makeStickyNote({ id: "1", title: "Old Title" });
      store.addNote(original);

      const updated = makeStickyNote({ id: "1", title: "New Title" });
      store.updateNote(updated);

      const notes = get(store.notes);
      expect(notes).toHaveLength(1);
      expect(notes[0].title).toBe("New Title");
    });

    it("does nothing when id does not match", () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1" }));

      store.updateNote(makeStickyNote({ id: "2", title: "Other" }));

      expect(get(store.notes)).toHaveLength(1);
      expect(get(store.notes)[0].title).toBe("Test Note");
    });
  });

  describe("updateNoteColor", () => {
    it("updates color locally then syncs", async () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1", color: "#ffeef8" }));
      mockUpdateStickyNote.mockResolvedValue(makeStickyNote({ id: "1", color: "#ff0000" }));

      await store.updateNoteColor("1", "#ff0000");

      // Color should be updated immediately (optimistic)
      const notes = get(store.notes);
      expect(notes[0].color).toBe("#ff0000");
      expect(mockUpdateStickyNote).toHaveBeenCalledWith("http://test:8000", { id: "1", color: "#ff0000" });
    });

    it("silently ignores sync errors", async () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1" }));
      mockUpdateStickyNote.mockRejectedValue(new Error("Server error"));

      // Should not throw
      await expect(store.updateNoteColor("1", "#00ff00")).resolves.toBeUndefined();

      // Local color was still updated
      expect(get(store.notes)[0].color).toBe("#00ff00");
    });
  });

  describe("removeNote", () => {
    it("removes note optimistically and syncs", async () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1" }));
      store.addNote(makeStickyNote({ id: "2" }));
      mockDeleteStickyNote.mockResolvedValue(true);

      await store.removeNote("1");

      expect(get(store.notes)).toHaveLength(1);
      expect(get(store.notes)[0].id).toBe("2");
      expect(mockDeleteStickyNote).toHaveBeenCalledWith("http://test:8000", "1");
    });

    it("silently ignores sync errors", async () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1" }));
      mockDeleteStickyNote.mockRejectedValue(new Error("Server error"));

      await expect(store.removeNote("1")).resolves.toBeUndefined();

      // Note was already removed optimistically
      expect(get(store.notes)).toHaveLength(0);
    });
  });

  describe("removeAllNotes", () => {
    it("clears all notes optimistically and syncs", async () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1" }));
      store.addNote(makeStickyNote({ id: "2" }));
      mockDeleteAllStickyNotes.mockResolvedValue(true);

      await store.removeAllNotes();

      expect(get(store.notes)).toHaveLength(0);
      expect(mockDeleteAllStickyNotes).toHaveBeenCalledWith("http://test:8000");
    });

    it("silently ignores sync errors", async () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1" }));
      mockDeleteAllStickyNotes.mockRejectedValue(new Error("Server error"));

      await expect(store.removeAllNotes()).resolves.toBeUndefined();

      // Notes were already cleared optimistically
      expect(get(store.notes)).toHaveLength(0);
    });
  });

  describe("filteredNotes derived store", () => {
    it("returns all notes when search query is empty", () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1", title: "Alpha" }));
      store.addNote(makeStickyNote({ id: "2", title: "Beta" }));
      store.setSearchQuery("");
      expect(get(store.filteredNotes)).toHaveLength(2);
    });

    it("filters by title", () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1", title: "Alpha Note" }));
      store.addNote(makeStickyNote({ id: "2", title: "Beta Note" }));
      store.setSearchQuery("Alpha");
      const filtered = get(store.filteredNotes);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("1");
    });

    it("filters by content", () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1", title: "A", content: "Important stuff" }));
      store.addNote(makeStickyNote({ id: "2", title: "B", content: "Other stuff" }));
      store.setSearchQuery("Important");
      const filtered = get(store.filteredNotes);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("1");
    });

    it("returns empty when no match", () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1", title: "Alpha" }));
      store.setSearchQuery("nonexistent");
      expect(get(store.filteredNotes)).toHaveLength(0);
    });

    it("is case insensitive", () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1", title: "Alpha Note" }));
      store.setSearchQuery("alpha note");
      expect(get(store.filteredNotes)).toHaveLength(1);
    });

    it("trims whitespace from query", () => {
      const store = createStickyNoteStore();
      store.addNote(makeStickyNote({ id: "1", title: "Alpha" }));
      store.setSearchQuery("  Alpha  ");
      expect(get(store.filteredNotes)).toHaveLength(1);
    });
  });
});

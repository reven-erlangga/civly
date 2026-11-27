import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

// Mock the repository service
vi.mock("../../features/content/sticky-note/shared/services/sticky-note-repository.service", () => ({
  createStickyNote: vi.fn(),
  updateStickyNote: vi.fn(),
}));

// Mock uiState
vi.mock("$lib/stores/ui/ui.svelte", () => ({
  uiState: { serverUrl: "http://127.0.0.1:8080/graphql" },
}));

import { createStickyNoteFormStore } from "./sticky-note-form.stores";
import {
  createStickyNote,
  updateStickyNote,
} from "../../features/content/sticky-note/shared/services/sticky-note-repository.service";
import { FormStatus } from "@shared/type/response.type";
import type { StickyNote } from "../../features/content/sticky-note/shared/types/sticky-note.type";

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

describe("createStickyNoteFormStore", () => {
  let mainStore: any;
  let formStore: ReturnType<typeof createStickyNoteFormStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    mainStore = {
      addNote: vi.fn(),
      updateNote: vi.fn(),
    };
    formStore = createStickyNoteFormStore(mainStore);
  });

  describe("initial state", () => {
    it("starts with empty form data", () => {
      const data = get(formStore.data);
      expect(data.title).toBe("");
      expect(data.content).toBe("");
      expect(data.color).toBe("#ffeef8");
    });

    it("starts with no errors", () => {
      expect(get(formStore.errors)).toEqual({});
    });

    it("starts with editingNote as null", () => {
      expect(get(formStore.editingNote)).toBeNull();
    });

    it("starts with idle status", () => {
      expect(get(formStore.status)).toBe(FormStatus.idle);
    });

    it("starts with empty message", () => {
      expect(get(formStore.message)).toBe("");
    });

    it("isLoading is false initially", () => {
      expect(get(formStore.isLoading)).toBe(false);
    });
  });

  describe("startCreate", () => {
    it("resets form state to initial values", () => {
      // First set some values
      formStore.updateField("title", "Test Note");
      formStore.updateField("content", "Some content");

      // Then reset
      formStore.startCreate();
      const data = get(formStore.data);
      expect(data.title).toBe("");
      expect(data.content).toBe("");
      expect(data.color).toBe("#ffeef8");
      expect(get(formStore.errors)).toEqual({});
      expect(get(formStore.status)).toBe(FormStatus.idle);
    });
  });

  describe("startEdit", () => {
    it("populates form data from a sticky note object", () => {
      const note = makeStickyNote({
        id: "123",
        title: "Edit Me",
        content: "Original content",
        color: "#ff0000",
      });

      formStore.startEdit(note);
      const data = get(formStore.data);
      expect(data.title).toBe("Edit Me");
      expect(data.content).toBe("Original content");
      expect(data.color).toBe("#ff0000");
      expect(get(formStore.editingNote)).toEqual(note);
    });

    it("resets errors and status", () => {
      const note = makeStickyNote({ id: "1", title: "Test" });
      formStore.startEdit(note);
      expect(get(formStore.errors)).toEqual({});
      expect(get(formStore.status)).toBe(FormStatus.idle);
    });

    it("uses default color when note has no color", () => {
      const note = makeStickyNote({ id: "1", title: "Test", color: undefined });
      formStore.startEdit(note);
      const data = get(formStore.data);
      expect(data.color).toBe("#ffeef8");
    });
  });

  describe("updateField", () => {
    it("updates the specified field value", () => {
      formStore.updateField("title", "New Title");
      expect(get(formStore.data).title).toBe("New Title");
    });

    it("clears the error for the field being updated", () => {
      formStore.updateField("title", "Valid Title");
      const errors = get(formStore.errors);
      expect(errors.title).toBeUndefined();
    });

    it("updates content field", () => {
      formStore.updateField("content", "New content");
      expect(get(formStore.data).content).toBe("New content");
    });

    it("updates color field", () => {
      formStore.updateField("color", "#00ff00");
      expect(get(formStore.data).color).toBe("#00ff00");
    });
  });

  describe("submitForm", () => {
    describe("validation error path", () => {
      it("returns false when title is empty", async () => {
        const result = await formStore.submitForm();
        expect(result).toBe(false);
      });

      it("sets field errors on validation failure", async () => {
        await formStore.submitForm();
        const errors = get(formStore.errors);
        expect(Object.keys(errors).length).toBeGreaterThan(0);
        expect(get(formStore.status)).toBe(FormStatus.error);
        expect(get(formStore.message)).toBe(
          "Mohon periksa kembali inputan formulir Anda.",
        );
      });

      it("returns false when title is too short", async () => {
        formStore.updateField("title", "A");
        formStore.updateField("content", "Some content");
        const result = await formStore.submitForm();
        expect(result).toBe(false);
      });

      it("returns false when content is empty", async () => {
        formStore.updateField("title", "Valid Title");
        const result = await formStore.submitForm();
        expect(result).toBe(false);
      });
    });

    describe("create path", () => {
      it("creates sticky note and calls mainStore.addNote on success", async () => {
        const createdNote = makeStickyNote({ id: "new-id", title: "New Note", content: "Content" });
        vi.mocked(createStickyNote).mockResolvedValue(createdNote);

        formStore.updateField("title", "New Note");
        formStore.updateField("content", "Content");
        const result = await formStore.submitForm();

        expect(result).toBe(true);
        expect(createStickyNote).toHaveBeenCalled();
        expect(mainStore.addNote).toHaveBeenCalledWith(createdNote);
        expect(get(formStore.status)).toBe(FormStatus.success);
      });

      it("handles API error during create", async () => {
        vi.mocked(createStickyNote).mockRejectedValue(
          new Error("Server unavailable"),
        );

        formStore.updateField("title", "New Note");
        formStore.updateField("content", "Content");
        const result = await formStore.submitForm();

        expect(result).toBe(false);
        expect(get(formStore.status)).toBe(FormStatus.error);
        expect(get(formStore.message)).toBe("Server unavailable");
      });

      it("handles error with fallback message during create", async () => {
        vi.mocked(createStickyNote).mockRejectedValue({});

        formStore.updateField("title", "New Note");
        formStore.updateField("content", "Content");
        const result = await formStore.submitForm();

        expect(result).toBe(false);
        expect(get(formStore.status)).toBe(FormStatus.error);
        expect(get(formStore.message)).toBe("Gagal menyimpan catatan.");
      });
    });

    describe("edit path", () => {
      it("updates sticky note and calls mainStore.updateNote on success", async () => {
        const note = makeStickyNote({ id: "123", title: "Existing", content: "Old content" });
        formStore.startEdit(note);

        const updatedNote = makeStickyNote({ id: "123", title: "Updated", content: "New content" });
        vi.mocked(updateStickyNote).mockResolvedValue(updatedNote);

        const result = await formStore.submitForm();

        expect(result).toBe(true);
        expect(updateStickyNote).toHaveBeenCalled();
        expect(mainStore.updateNote).toHaveBeenCalledWith(updatedNote);
        expect(get(formStore.status)).toBe(FormStatus.success);
      });

      it("handles API error during update", async () => {
        const note = makeStickyNote({ id: "123", title: "Existing" });
        formStore.startEdit(note);

        vi.mocked(updateStickyNote).mockRejectedValue(
          new Error("Update failed"),
        );

        const result = await formStore.submitForm();

        expect(result).toBe(false);
        expect(get(formStore.status)).toBe(FormStatus.error);
        expect(get(formStore.message)).toBe("Update failed");
      });
    });
  });
});

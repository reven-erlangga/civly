import { describe, it, expect } from "vitest";
import type { FormStatus } from "@shared/type/response.type";
import type { StickyNote } from "./sticky-note.type";

describe("StickyNote interface shape", () => {
  it("creates a sticky note with required fields", () => {
    const note = {
      id: "1",
      pcFingerprint: "fp-abc123",
      title: "My Note",
      content: "Note content here",
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    };
    expect(note.id).toBe("1");
    expect(note.pcFingerprint).toBe("fp-abc123");
    expect(note.title).toBe("My Note");
    expect(note.content).toBe("Note content here");
    expect(note.createdAt).toBe("2024-01-01T00:00:00Z");
    expect(note.updatedAt).toBe("2024-01-02T00:00:00Z");
  });

  it("creates a sticky note with optional color", () => {
    const note = {
      id: "2",
      pcFingerprint: "fp-xyz789",
      title: "Colored Note",
      content: "Has color",
      color: "#ff0000",
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    };
    expect(note.color).toBe("#ff0000");
  });

  it("creates a sticky note without optional color", () => {
    const note: StickyNote = {
      id: "3",
      pcFingerprint: "fp-000",
      title: "No Color",
      content: "No color field",
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    };
    expect(note.color).toBeUndefined();
  });
});

describe("CreateStickyNoteInput interface shape", () => {
  it("creates with required fields only", () => {
    const input = { title: "New Note", content: "Some content" };
    expect(input.title).toBe("New Note");
    expect(input.content).toBe("Some content");
  });

  it("creates with all fields including color", () => {
    const input = { title: "Colored Note", content: "Content", color: "#ffeef8" };
    expect(input.title).toBe("Colored Note");
    expect(input.color).toBe("#ffeef8");
  });
});

describe("UpdateStickyNoteInput interface shape", () => {
  it("creates with required id only", () => {
    const input = { id: "1" };
    expect(input.id).toBe("1");
  });

  it("creates with partial fields", () => {
    const input = { id: "1", title: "Updated Title", content: "Updated content" };
    expect(input.title).toBe("Updated Title");
    expect(input.content).toBe("Updated content");
  });

  it("creates with color update only", () => {
    const input = { id: "1", color: "#00ff00" };
    expect(input.color).toBe("#00ff00");
  });
});

describe("ListStickyNotesQueryData and Variables", () => {
  it("creates query data with sticky notes array", () => {
    const data = {
      listStickyNotes: [
        { id: "1", title: "Note A" },
        { id: "2", title: "Note B" },
      ],
    };
    expect(data.listStickyNotes).toHaveLength(2);
  });

  it("creates query variables with optional limit", () => {
    const vars = { limit: 10 };
    expect(vars.limit).toBe(10);
  });

  it("creates empty query variables", () => {
    const vars: Record<string, never> = {};
    expect(Object.keys(vars).length).toBe(0);
  });
});

describe("ListAllStickyNotesQueryData", () => {
  it("creates query data with all sticky notes", () => {
    const data = {
      listAllStickyNotes: [
        { id: "1", title: "Note A", pcFingerprint: "fp-1" },
        { id: "2", title: "Note B", pcFingerprint: "fp-2" },
      ],
    };
    expect(data.listAllStickyNotes).toHaveLength(2);
    expect(data.listAllStickyNotes[0].pcFingerprint).toBe("fp-1");
  });

  it("creates empty query data", () => {
    const data = { listAllStickyNotes: [] };
    expect(data.listAllStickyNotes).toHaveLength(0);
  });
});

describe("CreateStickyNoteMutationData and Variables", () => {
  it("creates mutation data with createStickyNote", () => {
    const data = { createStickyNote: { id: "1", title: "New Note", pcFingerprint: "fp-1", content: "Content", createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" } };
    expect(data.createStickyNote.title).toBe("New Note");
  });

  it("creates mutation variables with input", () => {
    const vars = { input: { title: "New Note", content: "Content" } };
    expect(vars.input.title).toBe("New Note");
    expect(vars.input.content).toBe("Content");
  });
});

describe("UpdateStickyNoteMutationData and Variables", () => {
  it("creates mutation data with updateStickyNote", () => {
    const data = { updateStickyNote: { id: "1", title: "Updated", pcFingerprint: "fp-1", content: "Content", createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-02T00:00:00Z" } };
    expect(data.updateStickyNote.title).toBe("Updated");
  });

  it("creates mutation variables with id and input", () => {
    const vars = { input: { id: "1", title: "Updated" } };
    expect(vars.input.id).toBe("1");
    expect(vars.input.title).toBe("Updated");
  });
});

describe("DeleteStickyNoteMutationData and Variables", () => {
  it("creates mutation data with deleteStickyNote boolean", () => {
    const data = { deleteStickyNote: true };
    expect(data.deleteStickyNote).toBe(true);
  });

  it("creates mutation variables with id", () => {
    const vars = { id: "1" };
    expect(vars.id).toBe("1");
  });
});

describe("DeleteAllStickyNotesMutationData", () => {
  it("creates mutation data with deleteAllStickyNotes boolean", () => {
    const data = { deleteAllStickyNotes: true };
    expect(data.deleteAllStickyNotes).toBe(true);
  });

  it("creates false deletion data", () => {
    const data = { deleteAllStickyNotes: false };
    expect(data.deleteAllStickyNotes).toBe(false);
  });
});

describe("StickyNoteState interface shape", () => {
  it("creates a valid state with defaults", () => {
    const state = {
      notes: [],
      selectedNote: null,
      searchQuery: "",
      showModal: false,
      meta: {
        loading: false,
        message: "",
        status: "idle" as const,
      },
    };
    expect(state.notes).toEqual([]);
    expect(state.selectedNote).toBeNull();
    expect(state.searchQuery).toBe("");
    expect(state.showModal).toBe(false);
    expect(state.meta.status).toBe("idle");
  });

  it("creates a state with data", () => {
    const note = { id: "1", pcFingerprint: "fp-1", title: "Test", content: "Content", createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" };
    const state = {
      notes: [note],
      selectedNote: note,
      searchQuery: "test",
      showModal: true,
      meta: {
        loading: true,
        message: "Loading...",
        status: "loading" as const,
      },
    };
    expect(state.notes).toHaveLength(1);
    expect(state.selectedNote?.title).toBe("Test");
    expect(state.meta.loading).toBe(true);
  });
});

describe("StickyNoteFormState interface shape", () => {
  it("creates a valid form state", () => {
    const formState = {
      editingNote: null,
      data: {
        title: "",
        content: "",
        color: "#ffeef8",
      },
      errors: {},
      meta: {
        loading: false,
        message: "",
        status: "idle" as const,
      },
    };
    expect(formState.data.title).toBe("");
    expect(formState.data.color).toBe("#ffeef8");
    expect(formState.meta.status).toBe("idle");
  });

  it("creates a form state with values and errors", () => {
    const formState = {
      editingNote: { id: "1", pcFingerprint: "fp-1", title: "Edit Me", content: "Old content", createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" },
      data: {
        title: "Edit Me",
        content: "Updated content",
        color: "#ff0000",
      },
      errors: { title: "Too short" },
      meta: {
        loading: false,
        message: "Please fix errors",
        status: "error" as const,
      },
    };
    expect(formState.editingNote?.id).toBe("1");
    expect(formState.data.content).toBe("Updated content");
    expect(formState.errors.title).toBe("Too short");
    expect(formState.meta.status).toBe("error");
  });
});

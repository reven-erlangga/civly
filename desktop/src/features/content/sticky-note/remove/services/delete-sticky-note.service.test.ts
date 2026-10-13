import { describe, it, expect, vi, beforeEach } from "vitest";

const {
    mockDeleteStickyNote,
    mockDeleteAllStickyNotes,
    mockResolveServerUrl,
} = vi.hoisted(() => ({
    mockDeleteStickyNote: vi.fn(),
    mockDeleteAllStickyNotes: vi.fn(),
    mockResolveServerUrl: vi.fn(() => "http://srv:8000"),
}));

vi.mock("../../shared/services/sticky-note-repository.service", () => ({
    deleteStickyNote: (...args: unknown[]) => mockDeleteStickyNote(...args),
    deleteAllStickyNotes: (...args: unknown[]) => mockDeleteAllStickyNotes(...args),
}));
vi.mock("@shared/utils/server-url.util", () => ({
    resolveServerUrl: () => mockResolveServerUrl(),
}));

import { deleteStickyNoteRemote, deleteAllStickyNotesRemote } from "./delete-sticky-note.service";

describe("delete-sticky-note.service", () => {
    beforeEach(() => {
        mockDeleteStickyNote.mockReset().mockResolvedValue(undefined);
        mockDeleteAllStickyNotes.mockReset().mockResolvedValue(undefined);
    });

    it("deleteStickyNoteRemote deletes one note on the resolved server", async () => {
        await deleteStickyNoteRemote("note-1");

        expect(mockDeleteStickyNote).toHaveBeenCalledWith("http://srv:8000", "note-1");
    });

    it("deleteAllStickyNotesRemote wipes every note on the resolved server", async () => {
        await deleteAllStickyNotesRemote();

        expect(mockDeleteAllStickyNotes).toHaveBeenCalledWith("http://srv:8000");
    });
});

import { describe, it, expect, vi, beforeEach } from "vitest";

const {
    mockUpdateStickyNote,
    mockUpdateStickyNoteLocal,
    mockResolveServerUrl,
} = vi.hoisted(() => ({
    mockUpdateStickyNote: vi.fn(),
    mockUpdateStickyNoteLocal: vi.fn(),
    mockResolveServerUrl: vi.fn(() => "http://srv:8000"),
}));

vi.mock("../../shared/services/sticky-note-repository.service", () => ({
    updateStickyNote: (...args: unknown[]) => mockUpdateStickyNote(...args),
    updateStickyNoteLocal: (...args: unknown[]) => mockUpdateStickyNoteLocal(...args),
}));
vi.mock("@shared/utils/server-url.util", () => ({
    resolveServerUrl: () => mockResolveServerUrl(),
}));

import { updateStickyNoteLocalSide, updateStickyNoteRemote } from "./update-sticky-note.service";

describe("update-sticky-note.service", () => {
    beforeEach(() => {
        mockUpdateStickyNote.mockReset().mockResolvedValue(undefined);
        mockUpdateStickyNoteLocal.mockReset().mockResolvedValue(undefined);
    });

    it("updateStickyNoteLocalSide persists locally only (no server url involved)", async () => {
        await updateStickyNoteLocalSide("note-1", { title: "Baru" });

        expect(mockUpdateStickyNoteLocal).toHaveBeenCalledWith("note-1", { title: "Baru" });
        expect(mockUpdateStickyNote).not.toHaveBeenCalled();
    });

    it("updateStickyNoteRemote syncs to the resolved server", async () => {
        await updateStickyNoteRemote({ id: "note-1", title: "Baru", content: "Isi" });

        expect(mockUpdateStickyNote).toHaveBeenCalledWith("http://srv:8000", {
            id: "note-1",
            title: "Baru",
            content: "Isi",
        });
    });
});

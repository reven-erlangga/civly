import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { get, writable } from "svelte/store";

const { mockStore, mockUpdateLocal, mockUpdateRemote } = vi.hoisted(() => ({
    mockStore: {
        filteredNotes: null as any,
        updateNote: vi.fn(),
        updateNoteColor: vi.fn(),
    },
    mockUpdateLocal: vi.fn(),
    mockUpdateRemote: vi.fn(),
}));

vi.mock("../../read/stores/sticky-note.stores", () => ({
    createStickyNoteStore: () => mockStore,
}));
vi.mock("../services/update-sticky-note.service", () => ({
    updateStickyNoteLocalSide: (...args: unknown[]) => mockUpdateLocal(...args),
    updateStickyNoteRemote: (...args: unknown[]) => mockUpdateRemote(...args),
}));

import {
    showColorPicker,
    toggleColorPicker,
    pickColor,
    debouncedSave,
    handleTitleInput,
    handleBlur,
    clearSaveTimers,
    _resetEditStickyNoteStore,
} from "./edit-sticky-note.stores";

describe("edit-sticky-note.store", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockUpdateLocal.mockResolvedValue(undefined);
        mockUpdateRemote.mockResolvedValue(undefined);
        vi.useFakeTimers();
        _resetEditStickyNoteStore();
        mockStore.filteredNotes = writable([
            { id: "n1", title: "Judul", content: "Isi", color: "#fff" },
            { id: "temp-9", title: "Baru", content: "", color: "#fff" },
        ]);
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("toggleColorPicker flips per-note visibility", () => {
        toggleColorPicker("n1");
        expect(get(showColorPicker)["n1"]).toBe(true);
        toggleColorPicker("n1");
        expect(get(showColorPicker)["n1"]).toBe(false);
    });

    it("pickColor applies the color and closes the picker", () => {
        toggleColorPicker("n1");

        pickColor("n1", "#7afcff");

        expect(mockStore.updateNoteColor).toHaveBeenCalledWith("n1", "#7afcff");
        expect(get(showColorPicker)["n1"]).toBe(false);
    });

    it("debouncedSave fires once after 500ms with the latest values", async () => {
        debouncedSave("n1", "v1", "c1");
        debouncedSave("n1", "v2", "c2");
        expect(mockUpdateLocal).not.toHaveBeenCalled();

        vi.advanceTimersByTime(500);
        await Promise.resolve();

        expect(mockUpdateLocal).toHaveBeenCalledTimes(1);
        expect(mockUpdateLocal).toHaveBeenCalledWith("n1", { title: "v2", content: "c2" });
    });

    it("handleTitleInput mutates the found note and schedules a save", async () => {
        handleTitleInput("n1", "Judul Baru");

        const note: any = (get(mockStore.filteredNotes) as any[]).find((n: any) => n.id === "n1");
        expect(note?.title).toBe("Judul Baru");
        expect(mockStore.updateNote).toHaveBeenCalled();

        vi.advanceTimersByTime(500);
        await Promise.resolve();
        expect(mockUpdateLocal).toHaveBeenCalledWith("n1", { title: "Judul Baru", content: "Isi" });
    });

    it("handleBlur skips remote sync for temp notes", async () => {
        await handleBlur({ id: "temp-9", title: "Baru", content: "" } as any);

        expect(mockUpdateRemote).not.toHaveBeenCalled();
    });

    it("handleBlur syncs persisted notes to the remote", async () => {
        mockUpdateRemote.mockResolvedValue(undefined);

        await handleBlur({ id: "n1", title: "Judul", content: "Isi" } as any);

        expect(mockUpdateRemote).toHaveBeenCalledWith({ id: "n1", title: "Judul", content: "Isi" });
    });

    it("clearSaveTimers cancels pending saves", () => {
        debouncedSave("n1", "v", "c");

        clearSaveTimers();
        vi.advanceTimersByTime(1000);

        expect(mockUpdateLocal).not.toHaveBeenCalled();
    });
});

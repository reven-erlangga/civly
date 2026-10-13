import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const { mockStore } = vi.hoisted(() => ({
    mockStore: {
        createNoteAndSync: vi.fn(),
    },
}));

vi.mock("../../read/stores/sticky-note.stores", () => ({
    createStickyNoteStore: () => mockStore,
}));

import { createQuickNote, isCreating, _resetCreateStickyNoteStore } from "./create-sticky-note.stores";

describe("create-sticky-note.store", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        _resetCreateStickyNoteStore();
    });

    it("createQuickNote flips isCreating, syncs with a random color, and resets", async () => {
        mockStore.createNoteAndSync.mockResolvedValue(undefined);

        const color = await createQuickNote("temp-1");

        expect(color).toMatch(/^#[0-9a-f]{6}$/i);
        expect(mockStore.createNoteAndSync).toHaveBeenCalledWith(color, "temp-1");
        expect(get(isCreating)).toBe(false);
    });

    it("isCreating returns to false even when sync fails", async () => {
        mockStore.createNoteAndSync.mockRejectedValue(new Error("offline"));

        await expect(createQuickNote("temp-2")).rejects.toThrow("offline");
        expect(get(isCreating)).toBe(false);
    });
});

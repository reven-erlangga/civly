import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const { mockService, mockAskConfirm } = vi.hoisted(() => ({
    mockService: {
        fetchTrashItems: vi.fn(),
        restoreItem: vi.fn(),
        permanentDelete: vi.fn(),
    },
    mockAskConfirm: vi.fn(),
}));

vi.mock("../services/trash.service", () => mockService);
vi.mock("@shared/utils/server-url.util", () => ({
    resolveServerUrl: () => "http://srv:8000",
}));
vi.mock("$lib/stores/confirm/confirm.svelte", () => ({
    askConfirm: (...args: unknown[]) => mockAskConfirm(...args),
}));
vi.mock("$lib/utils/i18n", () => ({ t: (key: string) => key }));

import { trashStore, trashItems } from "./trash.stores";

const item = (id: string) => ({ id, originalId: `orig-${id}`, name: `Item ${id}`, type: "procurement" as const, deletedAt: "2026-08-01T00:00:00Z" });

describe("trash.store", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        trashStore.reset();
    });

    it("loadTrash fetches items and clears loading state", async () => {
        mockService.fetchTrashItems.mockResolvedValue([item("1")]);

        await trashStore.loadTrash();

        expect(mockService.fetchTrashItems).toHaveBeenCalledWith("http://srv:8000");
        expect(get(trashStore).isLoading).toBe(false);
        expect(get(trashItems)).toHaveLength(1);
    });

    it("loadTrash records the error message on failure", async () => {
        mockService.fetchTrashItems.mockRejectedValue(new Error("offline"));

        await trashStore.loadTrash();

        expect(get(trashStore).error).toBe("offline");
        expect(get(trashStore).isLoading).toBe(false);
    });

    it("restoreTrashItem removes the restored item from the list", async () => {
        trashStore.setItems([item("1"), item("2")]);
        mockService.restoreItem.mockResolvedValue(undefined);

        await trashStore.restoreTrashItem("1");

        expect(mockService.restoreItem).toHaveBeenCalledWith("http://srv:8000", "1");
        expect(get(trashItems).map((i) => i.id)).toEqual(["2"]);
    });

    it("deleteTrashItemPermanently asks for confirmation first", async () => {
        trashStore.setItems([item("1")]);
        mockAskConfirm.mockResolvedValue(false);

        await trashStore.deleteTrashItemPermanently("1");

        expect(mockAskConfirm).toHaveBeenCalled();
        expect(mockService.permanentDelete).not.toHaveBeenCalled();
        expect(get(trashItems)).toHaveLength(1);
    });

    it("deleteTrashItemPermanently deletes after confirmation", async () => {
        trashStore.setItems([item("1")]);
        mockAskConfirm.mockResolvedValue(true);
        mockService.permanentDelete.mockResolvedValue(undefined);

        await trashStore.deleteTrashItemPermanently("1");

        expect(mockService.permanentDelete).toHaveBeenCalledWith("http://srv:8000", "1");
        expect(get(trashItems)).toHaveLength(0);
        expect(get(trashStore).isBusy).toBe(false);
    });

    it("removeItem filters locally without any service call", () => {
        trashStore.setItems([item("1"), item("2")]);

        trashStore.removeItem("1");

        expect(get(trashItems).map((i) => i.id)).toEqual(["2"]);
    });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockDeleteEventRemote = vi.fn();

vi.mock("../services/remove-event.service", () => ({
  deleteEventRemote: (...args: any[]) => mockDeleteEventRemote(...args),
}));

import {
  removeTarget,
  removeOpen,
  removeDeleting,
  removeError,
  openConfirmDelete,
  closeConfirmDelete,
  confirmDelete,
  _resetRemoveEventStore,
} from "./remove-event.stores";

function makeEvent(overrides: Record<string, unknown> = {}) {
  return {
    id: "e1",
    title: "Rapat Evaluasi",
    eventDate: "2026-01-10T09:00:00Z",
    ...overrides,
  };
}

describe("RemoveEventStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetRemoveEventStore();
  });

  it("initializes closed with no target", () => {
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
    expect(get(removeDeleting)).toBe(false);
    expect(get(removeError)).toBe("");
  });

  it("openConfirmDelete sets target and clears stale error", () => {
    openConfirmDelete(makeEvent() as any);
    expect(get(removeOpen)).toBe(true);
    expect(get(removeTarget)?.id).toBe("e1");
    expect(get(removeError)).toBe("");
  });

  it("closeConfirmDelete resets state", () => {
    openConfirmDelete(makeEvent() as any);
    closeConfirmDelete();
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
  });

  it("confirmDelete returns false without a target", async () => {
    expect(await confirmDelete()).toBe(false);
    expect(mockDeleteEventRemote).not.toHaveBeenCalled();
  });

  it("confirmDelete resets state and returns true on success", async () => {
    mockDeleteEventRemote.mockResolvedValue(true);
    openConfirmDelete(makeEvent() as any);
    const result = await confirmDelete();
    expect(result).toBe(true);
    expect(mockDeleteEventRemote).toHaveBeenCalledWith("e1");
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
  });

  it("confirmDelete sets inline error and returns false on failure", async () => {
    mockDeleteEventRemote.mockRejectedValue(new Error("Delete failed"));
    openConfirmDelete(makeEvent() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(removeError)).toBe("Delete failed");
    expect(get(removeOpen)).toBe(true);
  });

  it("confirmDelete uses fallback message when error has no message", async () => {
    mockDeleteEventRemote.mockRejectedValue({});
    openConfirmDelete(makeEvent() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(removeError)).toBe("Gagal menghapus event.");
  });
});

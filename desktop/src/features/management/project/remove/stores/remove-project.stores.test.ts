import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockDeleteProjectRemote = vi.fn();

vi.mock("../services/remove-project.service", () => ({
  deleteProjectRemote: (...args: any[]) => mockDeleteProjectRemote(...args),
}));

import {
  removeTarget,
  removeOpen,
  removeDeleting,
  removeError,
  openConfirmDelete,
  closeConfirmDelete,
  confirmDelete,
  _resetRemoveProjectStore,
} from "./remove-project.stores";

function makeProject(overrides: Record<string, unknown> = {}) {
  return {
    id: "pj1",
    code: "PRJ-001",
    name: "Proyek Pembangunan",
    budget: 500000,
    status: "ONGOING",
    priority: "High",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
    ...overrides,
  };
}

describe("RemoveProjectStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetRemoveProjectStore();
  });

  it("initializes closed with no target", () => {
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
    expect(get(removeDeleting)).toBe(false);
    expect(get(removeError)).toBe("");
  });

  it("openConfirmDelete sets target and clears stale error", () => {
    openConfirmDelete(makeProject() as any);
    expect(get(removeOpen)).toBe(true);
    expect(get(removeTarget)?.id).toBe("pj1");
    expect(get(removeError)).toBe("");
  });

  it("closeConfirmDelete resets state", () => {
    openConfirmDelete(makeProject() as any);
    closeConfirmDelete();
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
  });

  it("confirmDelete returns false without a target", async () => {
    expect(await confirmDelete()).toBe(false);
    expect(mockDeleteProjectRemote).not.toHaveBeenCalled();
  });

  it("confirmDelete resets state and returns true on success", async () => {
    mockDeleteProjectRemote.mockResolvedValue(true);
    openConfirmDelete(makeProject() as any);
    const result = await confirmDelete();
    expect(result).toBe(true);
    expect(mockDeleteProjectRemote).toHaveBeenCalledWith("pj1");
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
  });

  it("confirmDelete sets inline error and returns false on failure", async () => {
    mockDeleteProjectRemote.mockRejectedValue(new Error("Delete failed"));
    openConfirmDelete(makeProject() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(removeError)).toBe("Delete failed");
    expect(get(removeOpen)).toBe(true);
  });

  it("confirmDelete uses fallback message when error has no message", async () => {
    mockDeleteProjectRemote.mockRejectedValue({});
    openConfirmDelete(makeProject() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(removeError)).toBe("Gagal menghapus proyek.");
  });
});

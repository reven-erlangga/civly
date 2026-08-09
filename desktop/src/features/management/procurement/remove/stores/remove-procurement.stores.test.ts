import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockDeleteProcurementRemote = vi.fn();

vi.mock("../services/remove-procurement.service", () => ({
  deleteProcurementRemote: (...args: any[]) => mockDeleteProcurementRemote(...args),
}));

import {
  removeTarget,
  removeOpen,
  removeDeleting,
  removeError,
  openConfirmDelete,
  closeConfirmDelete,
  confirmDelete,
  _resetRemoveProcurementStore,
} from "./remove-procurement.stores";

function makeProcurement(overrides: Record<string, unknown> = {}) {
  return {
    id: "p1",
    code: "PRC-001",
    name: "Pengadaan Barang",
    budget: 100000,
    status: "ONGOING",
    priority: "High",
    ...overrides,
  };
}

describe("RemoveProcurementStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetRemoveProcurementStore();
  });

  it("initializes closed with no target", () => {
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
    expect(get(removeDeleting)).toBe(false);
    expect(get(removeError)).toBe("");
  });

  it("openConfirmDelete sets target and clears stale error", () => {
    openConfirmDelete(makeProcurement() as any);
    expect(get(removeOpen)).toBe(true);
    expect(get(removeTarget)?.id).toBe("p1");
    expect(get(removeError)).toBe("");
  });

  it("closeConfirmDelete resets state", () => {
    openConfirmDelete(makeProcurement() as any);
    closeConfirmDelete();
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
  });

  it("confirmDelete returns false without a target", async () => {
    expect(await confirmDelete()).toBe(false);
    expect(mockDeleteProcurementRemote).not.toHaveBeenCalled();
  });

  it("confirmDelete resets state and returns true on success", async () => {
    mockDeleteProcurementRemote.mockResolvedValue(true);
    openConfirmDelete(makeProcurement() as any);
    const result = await confirmDelete();
    expect(result).toBe(true);
    expect(mockDeleteProcurementRemote).toHaveBeenCalledWith("p1");
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
  });

  it("confirmDelete sets inline error and returns false on failure", async () => {
    mockDeleteProcurementRemote.mockRejectedValue(new Error("Delete failed"));
    openConfirmDelete(makeProcurement() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(removeError)).toBe("Delete failed");
    expect(get(removeOpen)).toBe(true);
  });

  it("confirmDelete uses fallback message when error has no message", async () => {
    mockDeleteProcurementRemote.mockRejectedValue({});
    openConfirmDelete(makeProcurement() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(removeError)).toBe("Gagal menghapus pengadaan.");
  });
});

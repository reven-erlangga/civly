import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockDeleteBackupNow = vi.fn();
const mockLoadBackups = vi.fn();

vi.mock("../services/delete-backup.service", () => ({
  deleteBackupNow: (...args: any[]) => mockDeleteBackupNow(...args),
}));
vi.mock("../../read/stores/backup.stores", () => ({
  createBackupStore: () => ({ loadBackups: mockLoadBackups }),
}));

import {
  deleteTarget,
  deleteOpen,
  deleteBusy,
  deleteError,
  openConfirmDelete,
  closeConfirmDelete,
  confirmDelete,
  _resetDeleteBackupStore,
} from "./delete-backup.stores";

function makeBackup(overrides: Record<string, unknown> = {}) {
  return {
    id: "b1",
    filename: "backup_2026-01-01.zip",
    filePath: "/",
    fileSize: 1024,
    status: "success",
    meta: {},
    remoteUrl: null,
    createdAt: "2026-01-01",
    restoredAt: null,
    ...overrides,
  };
}

describe("DeleteBackupStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetDeleteBackupStore();
  });

  it("initializes closed with no target", () => {
    expect(get(deleteOpen)).toBe(false);
    expect(get(deleteTarget)).toBeNull();
    expect(get(deleteBusy)).toBe(false);
    expect(get(deleteError)).toBe("");
  });

  it("openConfirmDelete sets target and clears stale error", () => {
    openConfirmDelete(makeBackup() as any);
    expect(get(deleteOpen)).toBe(true);
    expect(get(deleteTarget)?.id).toBe("b1");
    expect(get(deleteError)).toBe("");
  });

  it("closeConfirmDelete resets state", () => {
    openConfirmDelete(makeBackup() as any);
    closeConfirmDelete();
    expect(get(deleteOpen)).toBe(false);
    expect(get(deleteTarget)).toBeNull();
  });

  it("confirmDelete returns false without a target", async () => {
    expect(await confirmDelete()).toBe(false);
    expect(mockDeleteBackupNow).not.toHaveBeenCalled();
  });

  it("confirmDelete resets state, reloads list, and returns true on success", async () => {
    mockDeleteBackupNow.mockResolvedValue(true);
    openConfirmDelete(makeBackup() as any);
    const result = await confirmDelete();
    expect(result).toBe(true);
    expect(mockDeleteBackupNow).toHaveBeenCalledWith("b1");
    expect(mockLoadBackups).toHaveBeenCalled();
    expect(get(deleteOpen)).toBe(false);
    expect(get(deleteTarget)).toBeNull();
  });

  it("confirmDelete sets inline error when service returns false", async () => {
    mockDeleteBackupNow.mockResolvedValue(false);
    openConfirmDelete(makeBackup() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(deleteError)).toBe("Gagal menghapus backup.");
    expect(get(deleteOpen)).toBe(true);
  });

  it("confirmDelete sets inline error on failure", async () => {
    mockDeleteBackupNow.mockRejectedValue(new Error("Delete failed"));
    openConfirmDelete(makeBackup() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(deleteError)).toBe("Delete failed");
    expect(get(deleteOpen)).toBe(true);
    expect(get(deleteBusy)).toBe(false);
  });
});

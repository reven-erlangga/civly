import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockRestoreBackupNow = vi.fn();
const mockLoadBackups = vi.fn();

vi.mock("../services/restore-backup.service", () => ({
  restoreBackupNow: (...args: any[]) => mockRestoreBackupNow(...args),
}));
vi.mock("../../read/stores/backup.stores", () => ({
  createBackupStore: () => ({ loadBackups: mockLoadBackups }),
}));

import {
  restoreTarget,
  restoreOpen,
  restoreBusy,
  restoreError,
  openConfirmRestore,
  closeConfirmRestore,
  confirmRestore,
  _resetRestoreBackupStore,
} from "./restore-backup.stores";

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

describe("RestoreBackupStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetRestoreBackupStore();
  });

  it("initializes closed with no target", () => {
    expect(get(restoreOpen)).toBe(false);
    expect(get(restoreTarget)).toBeNull();
    expect(get(restoreBusy)).toBe(false);
    expect(get(restoreError)).toBe("");
  });

  it("openConfirmRestore sets target and clears stale error", () => {
    openConfirmRestore(makeBackup() as any);
    expect(get(restoreOpen)).toBe(true);
    expect(get(restoreTarget)?.id).toBe("b1");
    expect(get(restoreError)).toBe("");
  });

  it("closeConfirmRestore resets state", () => {
    openConfirmRestore(makeBackup() as any);
    closeConfirmRestore();
    expect(get(restoreOpen)).toBe(false);
    expect(get(restoreTarget)).toBeNull();
  });

  it("confirmRestore returns false without a target", async () => {
    expect(await confirmRestore()).toBe(false);
    expect(mockRestoreBackupNow).not.toHaveBeenCalled();
  });

  it("confirmRestore resets state, reloads list, and returns true on success", async () => {
    mockRestoreBackupNow.mockResolvedValue(true);
    openConfirmRestore(makeBackup() as any);
    const result = await confirmRestore();
    expect(result).toBe(true);
    expect(mockRestoreBackupNow).toHaveBeenCalledWith("b1");
    expect(mockLoadBackups).toHaveBeenCalled();
    expect(get(restoreOpen)).toBe(false);
    expect(get(restoreTarget)).toBeNull();
  });

  it("confirmRestore sets inline error when service returns false", async () => {
    mockRestoreBackupNow.mockResolvedValue(false);
    openConfirmRestore(makeBackup() as any);
    const result = await confirmRestore();
    expect(result).toBe(false);
    expect(get(restoreError)).toBe("Gagal melakukan restore.");
    expect(get(restoreOpen)).toBe(true);
  });

  it("confirmRestore sets inline error on failure", async () => {
    mockRestoreBackupNow.mockRejectedValue(new Error("Restore failed"));
    openConfirmRestore(makeBackup() as any);
    const result = await confirmRestore();
    expect(result).toBe(false);
    expect(get(restoreError)).toBe("Restore failed");
    expect(get(restoreOpen)).toBe(true);
    expect(get(restoreBusy)).toBe(false);
  });
});

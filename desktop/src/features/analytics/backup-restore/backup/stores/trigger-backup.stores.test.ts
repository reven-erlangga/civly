import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockTriggerBackupNow = vi.fn();
const mockLoadBackups = vi.fn();

vi.mock("../services/trigger-backup.service", () => ({
  triggerBackupNow: (...args: any[]) => mockTriggerBackupNow(...args),
}));
vi.mock("../../read/stores/backup.stores", () => ({
  createBackupStore: () => ({ loadBackups: mockLoadBackups }),
}));

import { isCreating, error, createBackupSnapshot, _resetTriggerBackupStore } from "./trigger-backup.stores";

describe("TriggerBackupStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetTriggerBackupStore();
  });

  it("initializes idle", () => {
    expect(get(isCreating)).toBe(false);
    expect(get(error)).toBe("");
  });

  it("sets isCreating during trigger and reloads list on success", async () => {
    mockTriggerBackupNow.mockResolvedValue({ id: "b1" });
    const result = await createBackupSnapshot();
    expect(result).toBe(true);
    expect(mockTriggerBackupNow).toHaveBeenCalled();
    expect(mockLoadBackups).toHaveBeenCalled();
    expect(get(isCreating)).toBe(false);
    expect(get(error)).toBe("");
  });

  it("sets inline error and returns false on failure", async () => {
    mockTriggerBackupNow.mockRejectedValue(new Error("Creation failed"));
    const result = await createBackupSnapshot();
    expect(result).toBe(false);
    expect(mockLoadBackups).not.toHaveBeenCalled();
    expect(get(isCreating)).toBe(false);
    expect(get(error)).toBe("Creation failed");
  });

  it("uses fallback message when error has no message", async () => {
    mockTriggerBackupNow.mockRejectedValue({});
    const result = await createBackupSnapshot();
    expect(result).toBe(false);
    expect(get(error)).toBe("Gagal membuat backup.");
  });
});

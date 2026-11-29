import { beforeEach, describe, expect, it, vi } from "vitest";

const mockList = vi.fn().mockResolvedValue([]);
const mockCreate = vi.fn();
const mockPick = vi.fn();
const mockRestore = vi.fn();
const mockRestart = vi.fn();

vi.mock("$lib/utils/i18n", () => ({
  t: (key: string) => key,
}));
vi.mock("$lib/stores/toast/toast.svelte", () => ({
  toastState: { show: vi.fn() },
}));
vi.mock("$lib/stores/ui/ui.svelte", () => ({
  uiState: { serverUrl: "" },
}));
vi.mock("../services/local-backup.service", () => ({
  listLocalBackups: (...args: any[]) => mockList(...args),
  createLocalBackup: (...args: any[]) => mockCreate(...args),
  pickBackupFile: (...args: any[]) => mockPick(...args),
  restoreLocalBackup: (...args: any[]) => mockRestore(...args),
  restartApplication: (...args: any[]) => mockRestart(...args),
  collectServerSnapshot: vi.fn(),
}));

import { localBackupState as state } from "./local-backup.stores.svelte";

describe("local backup store", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete (window as any).__TAURI_INTERNALS__;
    state._reset();
  });

  it("reports local backup as unavailable in a plain browser", () => {
    expect(state.available).toBe(false);
  });

  it("does not call IPC from the browser and explains why", async () => {
    await state.loadHistory();

    expect(mockList).not.toHaveBeenCalled();
    expect(state.entries).toEqual([]);
    expect(state.error).toBe("");
    // Rendered statically by the card, so the store must not duplicate it.
    expect(state.notice).toBe("");
  });

  it("blocks runBackup in the browser with a clear message", async () => {
    await state.runBackup();

    expect(mockCreate).not.toHaveBeenCalled();
    expect(state.error).toBe("preferences.backupOnlyDesktop");
    expect(state.busy).toBe(false);
  });

  it("blocks restore picker in the browser", async () => {
    await state.beginRestore();

    expect(mockPick).not.toHaveBeenCalled();
    expect(state.error).toBe("preferences.backupOnlyDesktop");
    expect(state.restoreOpen).toBe(false);
  });

  it("loads the local history when running inside Tauri", async () => {
    (window as any).__TAURI_INTERNALS__ = {};
    const entry = {
      fileName: "civly-2026-07-02.7z",
      path: "C:/Downloads/civly-2026-07-02.7z",
      size: 1024,
      modifiedAt: "2026-07-02T00:00:00Z",
      isSafety: false,
    };
    mockList.mockResolvedValueOnce([entry]);

    await state.loadHistory();

    expect(mockList).toHaveBeenCalledOnce();
    expect(state.entries).toEqual([entry]);
    expect(state.lastBackup).toEqual(entry);
    expect(state.notice).toBe("");
  });
});

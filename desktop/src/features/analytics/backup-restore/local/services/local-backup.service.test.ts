import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockInvoke, mockTriggerBackup } = vi.hoisted(() => ({
  mockInvoke: vi.fn(),
  mockTriggerBackup: vi.fn(),
}));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
}));
vi.mock("../../shared/services/backup-repository.service", () => ({
  triggerBackup: (...args: unknown[]) => mockTriggerBackup(...args),
}));

import {
  createLocalBackup,
  listLocalBackups,
  pickBackupFile,
  restoreLocalBackup,
  restartApplication,
  collectServerSnapshot,
} from "./local-backup.service";

const archiveInfo = {
  path: "C:/Users/me/Downloads/civly_backup_1.7z",
  fileName: "civly_backup_1.7z",
  size: 2048,
  modifiedAt: "2026-11-27T10:00:00Z",
  isSafety: false,
};

describe("local-backup.service", () => {
  beforeEach(() => {
    mockInvoke.mockReset();
    mockTriggerBackup.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates a backup with the server snapshot payload", async () => {
    mockInvoke.mockResolvedValue(archiveInfo);

    const result = await createLocalBackup('{"server":true}');

    expect(mockInvoke).toHaveBeenCalledWith("create_local_backup", {
      serverSnapshot: '{"server":true}',
    });
    expect(result).toEqual(archiveInfo);
  });

  it("sends null when the server snapshot is empty", async () => {
    mockInvoke.mockResolvedValue(archiveInfo);

    await createLocalBackup("   ");

    expect(mockInvoke).toHaveBeenCalledWith("create_local_backup", {
      serverSnapshot: null,
    });
  });

  it("lists local backups", async () => {
    mockInvoke.mockResolvedValue([archiveInfo]);

    const result = await listLocalBackups();

    expect(mockInvoke).toHaveBeenCalledWith("list_local_backups");
    expect(result).toHaveLength(1);
  });

  it("opens the native picker", async () => {
    mockInvoke.mockResolvedValue("C:/tmp/backup.7z");

    const result = await pickBackupFile();

    expect(mockInvoke).toHaveBeenCalledWith("pick_backup_file");
    expect(result).toBe("C:/tmp/backup.7z");
  });

  it("restores from an archive path", async () => {
    const outcome = {
      safetyBackupPath: "C:/tmp/safety.7z",
      restoredDb: true,
      restoredAttachments: true,
    };
    mockInvoke.mockResolvedValue(outcome);

    const result = await restoreLocalBackup("C:/tmp/backup.7z");

    expect(mockInvoke).toHaveBeenCalledWith("restore_local_backup", {
      archivePath: "C:/tmp/backup.7z",
    });
    expect(result).toEqual(outcome);
  });

  it("restarts the application", async () => {
    mockInvoke.mockResolvedValue(undefined);

    await restartApplication();

    expect(mockInvoke).toHaveBeenCalledWith("restart_app");
  });

  it("returns null when the server backup has no downloadable file", async () => {
    mockTriggerBackup.mockResolvedValue({ remoteUrl: null });

    const result = await collectServerSnapshot("http://srv:8000");

    expect(mockTriggerBackup).toHaveBeenCalledWith("http://srv:8000");
    expect(result).toBeNull();
  });

  it("downloads the server snapshot text", async () => {
    mockTriggerBackup.mockResolvedValue({
      remoteUrl: "https://cdn.example.com/backup.json",
    });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => '{"companies":[]}',
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await collectServerSnapshot("http://srv:8000");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://cdn.example.com/backup.json",
    );
    expect(result).toBe('{"companies":[]}');
  });

  it("throws when the server snapshot download fails", async () => {
    mockTriggerBackup.mockResolvedValue({
      remoteUrl: "https://cdn.example.com/backup.json",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    );

    await expect(collectServerSnapshot("http://srv:8000")).rejects.toThrow(
      "HTTP 404",
    );
  });
});

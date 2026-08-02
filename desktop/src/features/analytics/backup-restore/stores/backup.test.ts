import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockFetchBackups = vi.fn().mockResolvedValue([]);
const mockTriggerBackup = vi.fn().mockResolvedValue({
  id: "b1", filename: "backup_2026-01-01.zip", filePath: "/", fileSize: 1024,
  status: "success", meta: {}, createdAt: "2026-01-01", restoredAt: null,
});
const mockRestoreBackup = vi.fn().mockResolvedValue(true);
const mockDeleteBackup = vi.fn().mockResolvedValue(true);

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: { serverUrl: "http://test:8000" },
}));
vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => `${url}/graphql`,
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
}));
vi.mock("../services/backup-repository.service", () => ({
  fetchBackups: (...args: any[]) => mockFetchBackups(...args),
  triggerBackup: (...args: any[]) => mockTriggerBackup(...args),
  restoreBackup: (...args: any[]) => mockRestoreBackup(...args),
  deleteBackup: (...args: any[]) => mockDeleteBackup(...args),
}));

import { createBackupStore, _resetTestInstance } from "./backup.stores";
import { FormStatus } from "@shared/type/response.type";

describe("BackupStore", () => {
  let store: ReturnType<typeof createBackupStore>;

  beforeEach(async () => {
    vi.clearAllMocks();
    // Restore the configured server URL so tests don't leak state into each other.
    vi.mocked(await import("$lib/stores/ui.svelte")).uiState.serverUrl = "http://test:8000";
    _resetTestInstance();
    store = createBackupStore();
    store._reset();
  });

  describe("initialization", () => {
    it("initializes with empty backups", () => {
      expect(get(store.backups)).toEqual([]);
    });
    it("initializes with idle status", () => {
      expect(get(store.status)).toBe(FormStatus.idle);
    });
    it("initializes with loading false", () => {
      expect(get(store.isLoading)).toBe(false);
    });
    it("initializes with creating false", () => {
      expect(get(store.isCreating)).toBe(false);
    });
    it("initializes with showRestoreModal false", () => {
      expect(get(store.showRestoreModal)).toBe(false);
    });
    it("initializes with selectedBackup null", () => {
      expect(get(store.selectedBackup)).toBeNull();
    });
    it("initializes with empty search query", () => {
      expect(get(store.searchQuery)).toBe("");
    });
    it("is a singleton", () => {
      const store2 = createBackupStore();
      expect(store).toBe(store2);
    });
  });

  describe("setSearchQuery", () => {
    it("updates the search query", () => {
      store.setSearchQuery("test");
      expect(get(store.searchQuery)).toBe("test");
    });
  });

  describe("openRestoreModal", () => {
    it("sets selectedBackup and shows modal", () => {
      const backup = { id: "b1", filename: "test.zip", filePath: "/", fileSize: 0, status: "success" as const, meta: {}, remoteUrl: null, createdAt: null, restoredAt: null };
      store.openRestoreModal(backup);
      expect(get(store.selectedBackup)).toEqual(backup);
      expect(get(store.showRestoreModal)).toBe(true);
    });
  });

  describe("closeRestoreModal", () => {
    it("clears selectedBackup and hides modal", () => {
      const backup = { id: "b1", filename: "test.zip", filePath: "/", fileSize: 0, status: "success" as const, meta: {}, remoteUrl: null, createdAt: null, restoredAt: null };
      store.openRestoreModal(backup);
      store.closeRestoreModal();
      expect(get(store.selectedBackup)).toBeNull();
      expect(get(store.showRestoreModal)).toBe(false);
    });
  });

  describe("loadBackups", () => {
    it("sets loading state before fetch", () => {
      mockFetchBackups.mockImplementation(() => new Promise(() => {}));
      store.loadBackups();
      expect(get(store.isLoading)).toBe(true);
      expect(get(store.status)).toBe(FormStatus.loading);
    });

    it("populates backups on success", async () => {
      const backups = [
        { id: "b1", filename: "backup.zip", filePath: "/", fileSize: 1024, status: "success" as const, meta: {}, createdAt: "2026-01-01", restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      expect(get(store.backups)).toEqual(backups);
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);
    });

    it("uses uiState.serverUrl when configured", async () => {
      vi.mocked(await import("$lib/stores/ui.svelte")).uiState.serverUrl = "http://test:8000";
      mockFetchBackups.mockResolvedValue([]);
      await store.loadBackups();
      expect(mockFetchBackups).toHaveBeenCalledWith("http://test:8000");
    });

    it("sets a clear error when serverUrl is not configured", async () => {
      vi.mocked(await import("$lib/stores/ui.svelte")).uiState.serverUrl = "";
      await store.loadBackups();
      expect(mockFetchBackups).not.toHaveBeenCalled();
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toContain("Server backend belum dikonfigurasi");
    });

    it("sets error status on failure", async () => {
      mockFetchBackups.mockRejectedValue(new Error("Connection failed"));
      await store.loadBackups();
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Connection failed");
    });

    it("uses fallback message when error has no message", async () => {
      mockFetchBackups.mockRejectedValue({});
      await store.loadBackups();
      expect(get(store.message)).toBe("Gagal memuat daftar backup.");
    });
  });

  describe("createBackup", () => {
    it("sets isCreating and returns true on success", async () => {
      const result = await store.createBackup();
      expect(result).toBe(true);
      expect(get(store.isCreating)).toBe(false);
      expect(get(store.backups)).toHaveLength(1);
    });

    it("returns false and sets error on failure", async () => {
      mockTriggerBackup.mockRejectedValue(new Error("Creation failed"));
      const result = await store.createBackup();
      expect(result).toBe(false);
      expect(get(store.isCreating)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Creation failed");
    });

    it("uses fallback message on create failure", async () => {
      mockTriggerBackup.mockRejectedValue({});
      const result = await store.createBackup();
      expect(result).toBe(false);
      expect(get(store.message)).toBe("Gagal membuat backup.");
    });
  });

  describe("doRestore", () => {
    it("returns true and updates backup status on success", async () => {
      const backup = { id: "b1", filename: "test.zip", filePath: "/", fileSize: 1024, status: "success" as const, meta: {}, createdAt: "2026-01-01", restoredAt: null };
      mockFetchBackups.mockResolvedValue([backup]);
      await store.loadBackups();
      const result = await store.doRestore("b1");
      expect(result).toBe(true);
      expect(get(store.backups)[0].status).toBe("restored");
      expect(get(store.showRestoreModal)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);
      expect(get(store.message)).toBe("Backup berhasil dipulihkan!");
    });

    it("returns false and sets error on restore failure", async () => {
      mockRestoreBackup.mockRejectedValue(new Error("Restore failed"));
      const result = await store.doRestore("b1");
      expect(result).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Restore failed");
    });

    it("uses fallback message on restore failure", async () => {
      mockRestoreBackup.mockRejectedValue({});
      const result = await store.doRestore("b1");
      expect(result).toBe(false);
      expect(get(store.message)).toBe("Gagal melakukan restore.");
    });
  });

  describe("doDelete", () => {
    it("removes the backup and hides the modal on success", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 0, status: "success" as const, meta: {}, remoteUrl: null, createdAt: null, restoredAt: null },
        { id: "b2", filename: "b.zip", filePath: "/", fileSize: 0, status: "success" as const, meta: {}, remoteUrl: null, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      const result = await store.doDelete("b1");
      expect(result).toBe(true);
      expect(get(store.backups)).toHaveLength(1);
      expect(get(store.backups)[0].id).toBe("b2");
      expect(get(store.showDeleteModal)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);
      expect(get(store.message)).toBe("Backup berhasil dihapus.");
    });

    it("returns false and sets error on delete failure", async () => {
      mockDeleteBackup.mockRejectedValue(new Error("Delete failed"));
      const result = await store.doDelete("b1");
      expect(result).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Delete failed");
    });
  });

  describe("dismissAlert", () => {
    it("resets status to idle", () => {
      store.dismissAlert();
      expect(get(store.status)).toBe(FormStatus.idle);
      expect(get(store.message)).toBe("");
    });
  });

  describe("derived stores", () => {
    it("storageUsed computes total bytes for success backups", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 1024, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
        { id: "b2", filename: "b.zip", filePath: "/", fileSize: 2048, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
        { id: "b3", filename: "c.zip", filePath: "/", fileSize: 512, status: "failed" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      // 1024 + 2048 = 3072 bytes = ~3.0 KB
      expect(get(store.storageUsed)).toBe("3.0 KB");
    });

    it("storageUsed returns '0 B' when empty", () => {
      expect(get(store.storageUsed)).toBe("0 B");
    });

    it("autoBackupStatus detects automatic backups by meta.type", async () => {
      const backups = [
        { id: "b1", filename: "x.zip", filePath: "/", fileSize: 0, status: "success" as const, meta: { type: "automatic" }, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      expect(get(store.autoBackupStatus).enabled).toBe(true);
      expect(get(store.autoBackupStatus).count).toBe(1);
    });

    it("autoBackupStatus detects automatic backups by filename prefix", async () => {
      const backups = [
        { id: "b1", filename: "backup_2026-01-01.zip", filePath: "/", fileSize: 0, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      expect(get(store.autoBackupStatus).enabled).toBe(true);
    });

    it("autoBackupStatus returns disabled when no automatic backups", () => {
      expect(get(store.autoBackupStatus)).toEqual({ enabled: false, count: 0 });
    });

    it("filteredBackups returns all when search query is empty", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 0, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
        { id: "b2", filename: "b.zip", filePath: "/", fileSize: 0, status: "failed" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      store.setSearchQuery("");
      expect(get(store.filteredBackups)).toHaveLength(2);
    });

    it("filteredBackups filters by filename", async () => {
      const backups = [
        { id: "b1", filename: "important.zip", filePath: "/", fileSize: 0, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
        { id: "b2", filename: "other.zip", filePath: "/", fileSize: 0, status: "failed" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      store.setSearchQuery("important");
      expect(get(store.filteredBackups)).toHaveLength(1);
      expect(get(store.filteredBackups)[0].id).toBe("b1");
    });

    it("filteredBackups filters by status", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 0, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
        { id: "b2", filename: "b.zip", filePath: "/", fileSize: 0, status: "failed" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      store.setSearchQuery("failed");
      expect(get(store.filteredBackups)).toHaveLength(1);
    });
  });

  describe("formatBytes (via storageUsed derived store)", () => {
    it("returns '0 B' for 0 bytes", () => {
      expect(get(store.storageUsed)).toBe("0 B");
    });

    it("returns '512 B' for 512 bytes", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 512, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      expect(get(store.storageUsed)).toBe("512 B");
    });

    it("returns '1.0 KB' for 1024 bytes", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 1024, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      expect(get(store.storageUsed)).toBe("1.0 KB");
    });

    it("returns '1.5 KB' for 1536 bytes", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 1536, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      expect(get(store.storageUsed)).toBe("1.5 KB");
    });

    it("returns '1.0 MB' for 1048576 bytes", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 1048576, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      expect(get(store.storageUsed)).toBe("1.0 MB");
    });

    it("returns '1.5 MB' for 1572864 bytes", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 1572864, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      expect(get(store.storageUsed)).toBe("1.5 MB");
    });

    it("returns '1.0 GB' for 1073741824 bytes", async () => {
      const backups = [
        { id: "b1", filename: "a.zip", filePath: "/", fileSize: 1073741824, status: "success" as const, meta: {}, createdAt: null, restoredAt: null },
      ];
      mockFetchBackups.mockResolvedValue(backups);
      await store.loadBackups();
      expect(get(store.storageUsed)).toBe("1.0 GB");
    });
  });

  describe("doRestore with restoreBackup returning false", () => {
    it("returns false when restoreBackup returns boolean false", async () => {
      mockRestoreBackup.mockResolvedValue(false);
      const result = await store.doRestore("b1");
      expect(result).toBe(false);
    });
  });
});

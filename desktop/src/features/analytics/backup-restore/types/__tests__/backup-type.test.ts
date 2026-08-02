import { describe, it, expect } from "vitest";
import type { Backup, BackupStatus, ListBackupsQueryData, TriggerBackupMutationData, RestoreBackupMutationData, RestoreBackupMutationVariables, BackupState } from "../backup.type";

describe("BackupStatus type", () => {
  it("accepts 'success'", () => {
    const s: BackupStatus = "success";
    expect(s).toBe("success");
  });
  it("accepts 'failed'", () => {
    const s: BackupStatus = "failed";
    expect(s).toBe("failed");
  });
  it("accepts 'restored'", () => {
    const s: BackupStatus = "restored";
    expect(s).toBe("restored");
  });
});

describe("Backup interface", () => {
  it("shapes a full backup object", () => {
    const backup: Backup = {
      id: "b-1",
      filename: "backup.zip",
      filePath: "/backups/",
      fileSize: 1024,
      status: "success",
      meta: { type: "automatic" },
      remoteUrl: "https://ik.imagekit.io/x/backup.zip",
      createdAt: "2026-01-01T00:00:00Z",
      restoredAt: null,
    };
    expect(backup.id).toBe("b-1");
    expect(backup.fileSize).toBe(1024);
    expect(backup.meta.type).toBe("automatic");
  });

  it("shapes minimal backup with null dates", () => {
    const backup: Backup = {
      id: "b-2",
      filename: "manual.zip",
      filePath: "/",
      fileSize: 0,
      status: "failed",
      meta: {},
      remoteUrl: null,
      createdAt: null,
      restoredAt: null,
    };
    expect(backup.createdAt).toBeNull();
    expect(backup.status).toBe("failed");
  });
});

describe("ListBackupsQueryData", () => {
  it("shapes query data", () => {
    const data: ListBackupsQueryData = { backups: [] };
    expect(data.backups).toEqual([]);
  });
});

describe("TriggerBackupMutationData", () => {
  it("shapes mutation data", () => {
    const data: TriggerBackupMutationData = {
      triggerBackup: { id: "b-1", filename: "b.zip", filePath: "/", fileSize: 0, status: "success", meta: {}, remoteUrl: null, createdAt: null, restoredAt: null },
    };
    expect(data.triggerBackup.id).toBe("b-1");
  });
});

describe("RestoreBackupMutationData", () => {
  it("shapes mutation data", () => {
    const data: RestoreBackupMutationData = { restoreBackup: true };
    expect(data.restoreBackup).toBe(true);
  });
});

describe("RestoreBackupMutationVariables", () => {
  it("shapes mutation variables", () => {
    const vars: RestoreBackupMutationVariables = { id: "b-1" };
    expect(vars.id).toBe("b-1");
  });
});

describe("BackupState interface", () => {
  it("shapes default state", () => {
    const state: BackupState = {
      backups: [],
      selectedBackup: null,
      searchQuery: "",
      isCreating: false,
      showRestoreModal: false,
      showDeleteModal: false,
      meta: { loading: false, message: "", status: "idle" },
    };
    expect(state.meta.status).toBe("idle");
  });

  it("shapes loading state", () => {
    const state: BackupState = {
      backups: [],
      selectedBackup: null,
      searchQuery: "",
      isCreating: true,
      showRestoreModal: true,
      showDeleteModal: false,
      meta: { loading: true, message: "Loading...", status: "loading" },
    };
    expect(state.isCreating).toBe(true);
    expect(state.showRestoreModal).toBe(true);
  });
});

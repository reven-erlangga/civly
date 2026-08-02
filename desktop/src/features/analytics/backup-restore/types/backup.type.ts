export type BackupStatus = "success" | "failed" | "restored";

export interface Backup {
  id: string;
  filename: string;
  filePath: string;
  fileSize: number;
  status: BackupStatus;
  meta: Record<string, unknown>;
  remoteUrl: string | null;
  createdAt: string | null;
  restoredAt: string | null;
}

export interface ListBackupsQueryData {
  backups: Backup[];
}

export interface TriggerBackupMutationData {
  triggerBackup: Backup;
}

export interface RestoreBackupMutationData {
  restoreBackup: boolean;
}

export interface RestoreBackupMutationVariables {
  id: string;
}

export interface DeleteBackupMutationData {
  deleteBackup: boolean;
}

export interface DeleteBackupMutationVariables {
  id: string;
}

export interface BackupState {
  backups: Backup[];
  selectedBackup: Backup | null;
  searchQuery: string;
  isCreating: boolean;
  showRestoreModal: boolean;
  showDeleteModal: boolean;
  meta: {
    loading: boolean;
    message: string;
    status: "idle" | "loading" | "success" | "error" | "warning";
  };
}

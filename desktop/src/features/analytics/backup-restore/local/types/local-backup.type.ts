export interface LocalBackupInfo {
  path: string;
  fileName: string;
  size: number;
  modifiedAt: string;
  isSafety: boolean;
}

export interface RestoreOutcome {
  safetyBackupPath: string;
  restoredDb: boolean;
  restoredAttachments: boolean;
}

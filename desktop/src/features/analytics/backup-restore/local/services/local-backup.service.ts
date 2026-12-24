import { t } from "$lib/utils/i18n";
import { invoke } from "@tauri-apps/api/core";
import { triggerBackup } from "../../shared/services/backup-repository.service";
import type { LocalBackupInfo, RestoreOutcome } from "../types/local-backup.type";

/**
 * Create a full local backup archive (DB + attachments + optional server
 * snapshot). The archive is written to the user's Downloads folder.
 */
export async function createLocalBackup(
  serverSnapshot?: string | null,
): Promise<LocalBackupInfo> {
  return invoke<LocalBackupInfo>("create_local_backup", {
    serverSnapshot: serverSnapshot?.trim() ? serverSnapshot : null,
  });
}

/** Read the local backup history from the Downloads folder. */
export async function listLocalBackups(): Promise<LocalBackupInfo[]> {
  return invoke<LocalBackupInfo[]>("list_local_backups");
}

/** Open the native file picker limited to Civly `.7z` archives. */
export async function pickBackupFile(): Promise<string | null> {
  return invoke<string | null>("pick_backup_file");
}

/** Restore the selected archive and replace local data. */
export async function restoreLocalBackup(
  archivePath: string,
): Promise<RestoreOutcome> {
  return invoke<RestoreOutcome>("restore_local_backup", { archivePath });
}

/** Restart the app so restored data is loaded from scratch. */
export async function restartApplication(): Promise<void> {
  await invoke("restart_app");
}

/**
 * Trigger a snapshot on the backend and download it so it can be embedded in
 * the local archive. Returns `null` when the server has no downloadable file
 * (e.g. ImageKit is not configured).
 */
export async function collectServerSnapshot(
  serverUrl: string,
): Promise<string | null> {
  const backup = await triggerBackup(serverUrl);
  if (!backup.remoteUrl) return null;

  const response = await fetch(backup.remoteUrl);
  if (!response.ok) {
    throw new Error(
      t('backup.downloadSnapshotFailed', { status: String(response.status) }),
    );
  }
  return await response.text();
}

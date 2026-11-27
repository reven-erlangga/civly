import { t } from "$lib/utils/i18n";
import { toastState } from "$lib/stores/toast/toast.svelte";
import { uiState } from "$lib/stores/ui/ui.svelte";
import {
  collectServerSnapshot,
  createLocalBackup,
  listLocalBackups,
  pickBackupFile,
  restoreLocalBackup,
  restartApplication,
} from "../services/local-backup.service";
import type { LocalBackupInfo, RestoreOutcome } from "../types/local-backup.type";

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return String(error);
}

/**
 * Backup & restore state for the Settings card.
 *
 * Kept separate from the server backup store: this flow works fully offline
 * and only talks to the server when the user opts into including its snapshot.
 */
class LocalBackupState {
  busy = $state(false);
  restoring = $state(false);
  loadingHistory = $state(false);
  restarting = $state(false);

  error = $state("");
  notice = $state("");

  entries = $state<LocalBackupInfo[]>([]);
  lastBackup = $state<LocalBackupInfo | null>(null);

  includeServer = $state(false);

  restoreOpen = $state(false);
  selectedArchive = $state<string | null>(null);
  acknowledged = $state(false);
  restoreResult = $state<RestoreOutcome | null>(null);

  get recentEntries(): LocalBackupInfo[] {
    return this.entries.slice(0, 4);
  }

  get serverConfigured(): boolean {
    return Boolean(uiState.serverUrl?.trim());
  }

  clearMessages() {
    this.error = "";
    this.notice = "";
  }

  async loadHistory() {
    if (this.loadingHistory) return;
    this.loadingHistory = true;
    try {
      this.entries = await listLocalBackups();
      this.lastBackup = this.entries.find((entry) => !entry.isSafety) ?? null;
    } catch (error) {
      this.error = errorMessage(error);
    } finally {
      this.loadingHistory = false;
    }
  }

  async runBackup() {
    if (this.busy) return;
    this.busy = true;
    this.clearMessages();

    try {
      let snapshot: string | null = null;
      if (this.includeServer && this.serverConfigured) {
        try {
          snapshot = await collectServerSnapshot(uiState.serverUrl.trim());
          this.notice = snapshot
            ? t("preferences.backupServerIncluded")
            : t("preferences.backupServerSkipped");
        } catch (error) {
          this.notice = `${t("preferences.backupServerSkipped")} ${errorMessage(error)}`;
        }
      }

      const result = await createLocalBackup(snapshot);
      this.lastBackup = result;
      toastState.show(t("preferences.backupDone"), "success");
      await this.loadHistory();
    } catch (error) {
      this.error = `${t("preferences.backupFailed")} ${errorMessage(error)}`;
      toastState.show(this.error, "error");
    } finally {
      this.busy = false;
    }
  }

  async beginRestore() {
    if (this.restoring) return;
    this.clearMessages();
    try {
      const path = await pickBackupFile();
      if (!path) return;
      this.selectedArchive = path;
      this.acknowledged = false;
      this.restoreResult = null;
      this.restoreOpen = true;
    } catch (error) {
      this.error = errorMessage(error);
      toastState.show(this.error, "error");
    }
  }

  closeRestore() {
    if (this.restoring) return;
    this.restoreOpen = false;
    this.acknowledged = false;
  }

  async confirmRestore() {
    if (!this.selectedArchive || !this.acknowledged || this.restoring) return;
    this.restoring = true;
    this.error = "";
    try {
      this.restoreResult = await restoreLocalBackup(this.selectedArchive);
      this.restoreOpen = false;
      toastState.show(t("preferences.restoreDone"), "success");
    } catch (error) {
      this.error = `${t("preferences.restoreFailed")} ${errorMessage(error)}`;
      toastState.show(this.error, "error");
    } finally {
      this.restoring = false;
    }
  }

  async restartNow() {
    if (this.restarting) return;
    this.restarting = true;
    try {
      await restartApplication();
    } catch (error) {
      this.restarting = false;
      this.error = errorMessage(error);
    }
  }

  /** @internal Test helper to reset state between tests. */
  _reset() {
    this.busy = false;
    this.restoring = false;
    this.loadingHistory = false;
    this.restarting = false;
    this.error = "";
    this.notice = "";
    this.entries = [];
    this.lastBackup = null;
    this.includeServer = false;
    this.restoreOpen = false;
    this.selectedArchive = null;
    this.acknowledged = false;
    this.restoreResult = null;
  }
}

export const localBackupState = new LocalBackupState();

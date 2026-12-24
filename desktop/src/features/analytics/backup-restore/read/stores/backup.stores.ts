import { derived, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type { Backup, BackupState } from "../../shared/types/backup.type";
import { fetchBackups } from "../../shared/services/backup-repository.service";
import { FormStatus } from "@shared/type/response.type";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { uiState } from "$lib/stores/ui/ui.svelte";

const initialState: BackupState = {
  backups: [],
  searchQuery: "",
  meta: {
    loading: false,
    message: "",
    status: FormStatus.idle,
  },
};

let instance: ReturnType<typeof createBackupStoreInternal> | null = null;

function createBackupStoreInternal() {
  const state = writable<BackupState>({ ...initialState });

  const backups = derived(state, ($state) => $state.backups);
  const searchQuery = derived(state, ($state) => $state.searchQuery);
  const isLoading = derived(state, ($state) => $state.meta.loading);
  const status = derived(state, ($state) => $state.meta.status);
  const message = derived(state, ($state) => $state.meta.message);

  const storageUsed = derived(backups, ($backups) => {
    const totalBytes = $backups
      .filter((b) => b.status === "success")
      .reduce((sum, b) => sum + b.fileSize, 0);
    return formatBytes(totalBytes);
  });

  const autoBackupStatus = derived(backups, ($backups) => {
    const autoBackups = $backups.filter((b) =>
      b.meta?.type === "automatic" || b.filename.startsWith("backup_"),
    );
    if (autoBackups.length > 0) {
      return { enabled: true, count: autoBackups.length };
    }
    return { enabled: false, count: 0 };
  });

  const filteredBackups = derived(
    [backups, searchQuery],
    ([$backups, $searchQuery]) => {
      const query = $searchQuery.trim().toLowerCase();
      if (!query) return $backups;
      return $backups.filter(
        (b) =>
          b.filename.toLowerCase().includes(query) ||
          b.status.toLowerCase().includes(query),
      );
    },
  );

  function setSearchQuery(query: string) {
    state.update((curr) => ({ ...curr, searchQuery: query }));
  }

  async function loadBackups() {
    // Backup lokal tetap jalan tanpa server; jangan lempar error ke UI.
    if (!uiState.serverUrl?.trim()) {
      state.update((curr) => ({
        ...curr,
        backups: [],
        meta: { loading: false, status: FormStatus.idle, message: "" },
      }));
      return;
    }
    const serverUrl = resolveServerUrl();

    state.update((curr) => ({
      ...curr,
      meta: { ...curr.meta, loading: true, status: FormStatus.loading },
    }));
    try {
      const remoteData = await fetchBackups(serverUrl);

      state.update((curr) => ({
        ...curr,
        backups: remoteData,
        meta: { loading: false, status: FormStatus.success, message: "" },
      }));
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        meta: {
          loading: false,
          status: FormStatus.error,
          message: error.message || t('backup.listFailed'),
        },
      }));
    }
  }

  function dismissAlert() {
    state.update((curr) => ({
      ...curr,
      meta: { ...curr.meta, status: FormStatus.idle, message: "" },
    }));
  }

  function _reset() {
    state.set({ ...initialState });
  }

  return {
    state,
    backups,
    searchQuery,
    isLoading,
    status,
    message,
    storageUsed,
    autoBackupStatus,
    filteredBackups,
    setSearchQuery,
    loadBackups,
    dismissAlert,
    _reset,
  };
}

export function createBackupStore() {
  return (instance ??= createBackupStoreInternal());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
  instance = null;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), sizes.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

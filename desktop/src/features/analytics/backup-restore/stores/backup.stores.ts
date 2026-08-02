import { derived, writable } from "svelte/store";
import type { Backup, BackupState } from "../types/backup.type";
import {
  fetchBackups,
  triggerBackup,
  restoreBackup,
  deleteBackup,
} from "../services/backup-repository.service";
import { uiState } from "$lib/stores/ui.svelte";
import { FormStatus } from "@shared/type/response.type";

const initialState: BackupState = {
  backups: [],
  selectedBackup: null,
  searchQuery: "",
  isCreating: false,
  showRestoreModal: false,
  showDeleteModal: false,
  meta: {
    loading: false,
    message: "",
    status: FormStatus.idle,
  },
};

/**
 * Resolve the backend GraphQL URL from the configured server URL.
 * Throws a clear, actionable error when the server is not configured yet so
 * the UI can guide the user instead of silently hitting a stale fallback.
 */
function resolveServerUrl(): string {
  const url = uiState.serverUrl?.trim();
  if (!url) {
    throw new Error(
      "Server backend belum dikonfigurasi. Buka Settings untuk mengatur alamat server.",
    );
  }
  return url;
}


let instance: ReturnType<typeof createBackupStoreInternal> | null = null;

function createBackupStoreInternal() {
  const state = writable<BackupState>({ ...initialState });

  const backups = derived(state, ($state) => $state.backups);
  const selectedBackup = derived(state, ($state) => $state.selectedBackup);
  const searchQuery = derived(state, ($state) => $state.searchQuery);
  const isCreating = derived(state, ($state) => $state.isCreating);
  const showRestoreModal = derived(state, ($state) => $state.showRestoreModal);
  const showDeleteModal = derived(state, ($state) => $state.showDeleteModal);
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

  function openRestoreModal(backup: Backup) {
    state.update((curr) => ({
      ...curr,
      selectedBackup: backup,
      showRestoreModal: true,
    }));
  }

  function closeRestoreModal() {
    state.update((curr) => ({
      ...curr,
      selectedBackup: null,
      showRestoreModal: false,
    }));
  }

  function openDeleteModal(backup: Backup) {
    state.update((curr) => ({
      ...curr,
      selectedBackup: backup,
      showDeleteModal: true,
    }));
  }

  function closeDeleteModal() {
    state.update((curr) => ({
      ...curr,
      selectedBackup: null,
      showDeleteModal: false,
    }));
  }

  async function loadBackups() {
    state.update((curr) => ({
      ...curr,
      meta: { ...curr.meta, loading: true, status: FormStatus.loading },
    }));
    try {
      const serverUrl = resolveServerUrl();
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
          message: error.message || "Gagal memuat daftar backup.",
        },
      }));
    }
  }

  async function createBackup(): Promise<boolean> {
    state.update((curr) => ({
      ...curr,
      isCreating: true,
    }));
    try {
      const serverUrl = resolveServerUrl();
      const newBackup = await triggerBackup(serverUrl);

      state.update((curr) => ({
        ...curr,
        backups: [newBackup, ...curr.backups],
        isCreating: false,
      }));
      return true;
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        isCreating: false,
        meta: {
          loading: false,
          status: FormStatus.error,
          message: error.message || "Gagal membuat backup.",
        },
      }));
      return false;
    }
  }

  async function doRestore(id: string): Promise<boolean> {
    try {
      const serverUrl = resolveServerUrl();
      const success = await restoreBackup(serverUrl, id);

      if (success) {
        // Update backup status locally
        state.update((curr) => ({
          ...curr,
          backups: curr.backups.map((b) =>
            b.id === id ? { ...b, status: "restored" as const, restoredAt: new Date().toISOString() } : b,
          ),
          showRestoreModal: false,
          selectedBackup: null,
          meta: {
            loading: false,
            status: FormStatus.success,
            message: "Backup berhasil dipulihkan!",
          },
        }));
      }
      return success;
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        meta: {
          loading: false,
          status: FormStatus.error,
          message: error.message || "Gagal melakukan restore.",
        },
      }));
      return false;
    }
  }

  async function doDelete(id: string): Promise<boolean> {
    try {
      const serverUrl = resolveServerUrl();
      const success = await deleteBackup(serverUrl, id);

      if (success) {
        state.update((curr) => ({
          ...curr,
          backups: curr.backups.filter((b) => b.id !== id),
          showDeleteModal: false,
          selectedBackup: null,
          meta: {
            loading: false,
            status: FormStatus.success,
            message: "Backup berhasil dihapus.",
          },
        }));
      }
      return success;
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        meta: {
          loading: false,
          status: FormStatus.error,
          message: error.message || "Gagal menghapus backup.",
        },
      }));
      return false;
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
    selectedBackup,
    searchQuery,
    isCreating,
    showRestoreModal,
    showDeleteModal,
    isLoading,
    status,
    message,
    storageUsed,
    autoBackupStatus,
    filteredBackups,
    setSearchQuery,
    openRestoreModal,
    closeRestoreModal,
    openDeleteModal,
    closeDeleteModal,
    loadBackups,
    createBackup,
    doRestore,
    doDelete,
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

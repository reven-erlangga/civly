import { writable } from "svelte/store";
import type { Backup } from "../types/backup.type";

interface BackupActionsState {
    selectedBackup: Backup | null;
    isCreating: boolean;
    isRestoring: boolean;
}

const initialState: BackupActionsState = {
    selectedBackup: null,
    isCreating: false,
    isRestoring: false,
};

function createBackupActionsStore() {
    const { subscribe, set, update } = writable<BackupActionsState>(initialState);

    return {
        subscribe,
        set,
        update,

        selectBackup(backup: Backup | null) {
            update((s) => ({ ...s, selectedBackup: backup }));
        },

        setCreating(creating: boolean) {
            update((s) => ({ ...s, isCreating: creating }));
        },

        setRestoring(restoring: boolean) {
            update((s) => ({ ...s, isRestoring: restoring }));
        },

        reset() {
            set(initialState);
        },
    };
}

export const backupActionsStore = createBackupActionsStore();

// Utility functions
export function getStatusClass(status: string): string {
    switch (status) {
        case "success": return "status-success";
        case "failed": return "status-failed";
        case "restored": return "status-restored";
        default: return "status-pending";
    }
}

export function formatDate(dateStr: string | null): string {
    if (!dateStr) return "-";
    try {
        return new Date(dateStr).toLocaleDateString("id-ID", {
            year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
        });
    } catch { return dateStr; }
}

export function formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

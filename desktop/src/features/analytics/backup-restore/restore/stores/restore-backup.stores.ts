import { derived, get, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type { Backup } from "../../shared/types/backup.type";
import { restoreBackupNow } from "../services/restore-backup.service";
import { createBackupStore } from "../../read/stores/backup.stores";

interface RestoreBackupState {
    target: Backup | null;
    open: boolean;
    busy: boolean;
    error: string;
}

const initialState: RestoreBackupState = {
    target: null,
    open: false,
    busy: false,
    error: "",
};

const state = writable<RestoreBackupState>({ ...initialState });

export const restoreTarget = derived(state, (s) => s.target);
export const restoreOpen = derived(state, (s) => s.open);
export const restoreBusy = derived(state, (s) => s.busy);
export const restoreError = derived(state, (s) => s.error);

/** Open the restore confirmation modal for a backup. */
export function openConfirmRestore(backup: Backup): void {
    state.set({ target: backup, open: true, busy: false, error: "" });
}

export function closeConfirmRestore(): void {
    state.set({ ...initialState });
}

/**
 * Confirm restore of the currently targeted backup.
 * Returns true when the backup was successfully restored.
 */
export async function confirmRestore(): Promise<boolean> {
    const target = get(state).target;
    if (!target) return false;
    state.update((s) => ({ ...s, busy: true, error: "" }));
    try {
        const ok = await restoreBackupNow(target.id);
        if (ok) {
            state.set({ ...initialState });
            await createBackupStore().loadBackups();
        } else {
            state.update((s) => ({ ...s, busy: false, error: t('backup.restoreFailed') }));
        }
        return ok;
    } catch (e: any) {
        state.update((s) => ({ ...s, busy: false, error: e?.message || t('backup.restoreFailed') }));
        return false;
    }
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetRestoreBackupStore(): void {
    state.set({ ...initialState });
}

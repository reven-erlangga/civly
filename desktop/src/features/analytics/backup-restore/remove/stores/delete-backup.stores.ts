import { derived, get, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type { Backup } from "../../shared/types/backup.type";
import { deleteBackupNow } from "../services/delete-backup.service";
import { createBackupStore } from "../../read/stores/backup.stores";

interface DeleteBackupState {
    target: Backup | null;
    open: boolean;
    busy: boolean;
    error: string;
}

const initialState: DeleteBackupState = {
    target: null,
    open: false,
    busy: false,
    error: "",
};

const state = writable<DeleteBackupState>({ ...initialState });

export const deleteTarget = derived(state, (s) => s.target);
export const deleteOpen = derived(state, (s) => s.open);
export const deleteBusy = derived(state, (s) => s.busy);
export const deleteError = derived(state, (s) => s.error);

/** Open the delete confirmation modal for a backup. */
export function openConfirmDelete(backup: Backup): void {
    state.set({ target: backup, open: true, busy: false, error: "" });
}

export function closeConfirmDelete(): void {
    state.set({ ...initialState });
}

/**
 * Confirm deletion of the currently targeted backup.
 * Returns true when the backup was successfully removed.
 */
export async function confirmDelete(): Promise<boolean> {
    const target = get(state).target;
    if (!target) return false;
    state.update((s) => ({ ...s, busy: true, error: "" }));
    try {
        const ok = await deleteBackupNow(target.id);
        if (ok) {
            state.set({ ...initialState });
            await createBackupStore().loadBackups();
        } else {
            state.update((s) => ({ ...s, busy: false, error: t('backup.deleteFailed') }));
        }
        return ok;
    } catch (e: any) {
        state.update((s) => ({ ...s, busy: false, error: e?.message || t('backup.deleteFailed') }));
        return false;
    }
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetDeleteBackupStore(): void {
    state.set({ ...initialState });
}

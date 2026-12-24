import { derived, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import { triggerBackupNow } from "../services/trigger-backup.service";
import { createBackupStore } from "../../read/stores/backup.stores";

interface TriggerBackupState {
    isCreating: boolean;
    error: string;
}

const initialState: TriggerBackupState = {
    isCreating: false,
    error: "",
};

const state = writable<TriggerBackupState>({ ...initialState });

export const isCreating = derived(state, (s) => s.isCreating);
export const error = derived(state, (s) => s.error);

/**
 * Trigger a new backup and refresh the backup list on success.
 * Returns true when the snapshot was created.
 */
export async function createBackupSnapshot(): Promise<boolean> {
    state.update((s) => ({ ...s, isCreating: true, error: "" }));
    try {
        await triggerBackupNow();
        await createBackupStore().loadBackups();
        state.set({ ...initialState });
        return true;
    } catch (e: any) {
        state.set({ isCreating: false, error: e?.message || t('backup.createFailed') });
        return false;
    }
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetTriggerBackupStore(): void {
    state.set({ ...initialState });
}

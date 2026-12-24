import { derived, get, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type { Procurement } from "../../shared/types/procurement.type";
import { deleteProcurementRemote } from "../services/remove-procurement.service";

interface RemoveProcurementState {
    target: Procurement | null;
    open: boolean;
    deleting: boolean;
    error: string;
}

const initialState: RemoveProcurementState = {
    target: null,
    open: false,
    deleting: false,
    error: "",
};

const state = writable<RemoveProcurementState>({ ...initialState });

export const removeTarget = derived(state, (s) => s.target);
export const removeOpen = derived(state, (s) => s.open);
export const removeDeleting = derived(state, (s) => s.deleting);
export const removeError = derived(state, (s) => s.error);

/** Open the delete confirmation modal for a procurement. */
export function openConfirmDelete(procurement: Procurement): void {
    state.set({ target: procurement, open: true, deleting: false, error: "" });
}

export function closeConfirmDelete(): void {
    state.set({ ...initialState });
}

/**
 * Confirm deletion of the currently targeted procurement.
 * Returns true when the procurement was successfully removed.
 */
export async function confirmDelete(): Promise<boolean> {
    const target = get(state).target;
    if (!target) return false;
    state.update((s) => ({ ...s, deleting: true, error: "" }));
    try {
        const ok = await deleteProcurementRemote(target.id);
        state.set({ ...initialState });
        return ok;
    } catch (error: any) {
        state.update((s) => ({
            ...s,
            deleting: false,
            error: error?.message || t('procurement.deleteFailed'),
        }));
        return false;
    }
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetRemoveProcurementStore(): void {
    state.set({ ...initialState });
}

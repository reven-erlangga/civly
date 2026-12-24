import { derived, get, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type { Event } from "../../shared/types/event.type";
import { deleteEventRemote } from "../services/remove-event.service";

interface RemoveEventState {
    target: Event | null;
    open: boolean;
    deleting: boolean;
    error: string;
}

const initialState: RemoveEventState = {
    target: null,
    open: false,
    deleting: false,
    error: "",
};

const state = writable<RemoveEventState>({ ...initialState });

export const removeTarget = derived(state, (s) => s.target);
export const removeOpen = derived(state, (s) => s.open);
export const removeDeleting = derived(state, (s) => s.deleting);
export const removeError = derived(state, (s) => s.error);

/** Open the delete confirmation modal for an event. */
export function openConfirmDelete(event: Event): void {
    state.set({ target: event, open: true, deleting: false, error: "" });
}

export function closeConfirmDelete(): void {
    state.set({ ...initialState });
}

/**
 * Confirm deletion of the currently targeted event.
 * Returns true when the event was successfully removed.
 */
export async function confirmDelete(): Promise<boolean> {
    const target = get(state).target;
    if (!target) return false;
    state.update((s) => ({ ...s, deleting: true, error: "" }));
    try {
        const ok = await deleteEventRemote(target.id);
        state.set({ ...initialState });
        return ok;
    } catch (error: any) {
        state.update((s) => ({
            ...s,
            deleting: false,
            error: error?.message || t('event.deleteFailed'),
        }));
        return false;
    }
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetRemoveEventStore(): void {
    state.set({ ...initialState });
}

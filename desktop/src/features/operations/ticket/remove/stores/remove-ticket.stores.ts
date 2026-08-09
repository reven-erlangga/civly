import { derived, get, writable } from "svelte/store";
import type { Ticket } from "../../shared/types/ticket.type";
import { deleteTicketRemote } from "../services/remove-ticket.service";

interface RemoveTicketState {
    target: Ticket | null;
    open: boolean;
    deleting: boolean;
    error: string;
}

const initialState: RemoveTicketState = {
    target: null,
    open: false,
    deleting: false,
    error: "",
};

const state = writable<RemoveTicketState>({ ...initialState });

export const removeTarget = derived(state, (s) => s.target);
export const removeOpen = derived(state, (s) => s.open);
export const removeDeleting = derived(state, (s) => s.deleting);
export const removeError = derived(state, (s) => s.error);

/** Open the delete confirmation modal for a ticket. */
export function openConfirmDelete(ticket: Ticket): void {
    state.set({ target: ticket, open: true, deleting: false, error: "" });
}

export function closeConfirmDelete(): void {
    state.set({ ...initialState });
}

/**
 * Confirm deletion of the currently targeted ticket.
 * Returns true when the ticket was successfully removed.
 */
export async function confirmDelete(): Promise<boolean> {
    const target = get(state).target;
    if (!target) return false;
    state.update((s) => ({ ...s, deleting: true, error: "" }));
    try {
        const ok = await deleteTicketRemote(target.id);
        state.set({ ...initialState });
        return ok;
    } catch (error: any) {
        state.update((s) => ({
            ...s,
            deleting: false,
            error: error?.message || "Gagal menghapus ticket.",
        }));
        return false;
    }
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetRemoveTicketStore(): void {
    state.set({ ...initialState });
}

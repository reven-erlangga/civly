import { derived, writable } from "svelte/store";
import { createStickyNoteStore } from "../../read/stores/sticky-note.stores";
import {
    deleteStickyNoteRemote,
    deleteAllStickyNotesRemote,
} from "../services/delete-sticky-note.service";

interface RemoveStickyNoteState {
    /** Set of note ids currently being removed. */
    removingIds: string[];
    /** True while "delete all" is in flight. */
    removingAll: boolean;
}

const initialState: RemoveStickyNoteState = {
    removingIds: [],
    removingAll: false,
};

const state = writable<RemoveStickyNoteState>({ ...initialState });

export const removingIds = derived(state, (s) => s.removingIds);
export const removingAll = derived(state, (s) => s.removingAll);

/** Remove a single note (optimistic local removal + best-effort remote sync). */
export async function removeNote(id: string) {
    state.update((s) => ({ ...s, removingIds: [...s.removingIds, id] }));
    // Optimistic local removal first (also removes from local SQLite offline-first).
    createStickyNoteStore().state.update((curr) => ({
        ...curr,
        notes: curr.notes.filter((n) => n.id !== id),
    }));
    try {
        await deleteStickyNoteRemote(id);
    } catch {
        // ignore — local-first
    }
    state.update((s) => ({
        ...s,
        removingIds: s.removingIds.filter((x) => x !== id),
    }));
}

/** Remove all notes (optimistic local clear + best-effort remote sync). */
export async function removeAllNotes() {
    state.update((s) => ({ ...s, removingAll: true }));
    createStickyNoteStore().state.update((curr) => ({ ...curr, notes: [] }));
    try {
        await deleteAllStickyNotesRemote();
    } catch {
        // ignore — local-first
    }
    state.update((s) => ({ ...s, removingAll: false }));
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetRemoveStickyNoteStore(): void {
    state.set({ ...initialState });
}

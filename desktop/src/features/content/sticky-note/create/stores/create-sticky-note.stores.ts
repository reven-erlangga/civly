import { derived, writable } from "svelte/store";
import { createStickyNoteStore } from "../../read/stores/sticky-note.stores";
import { randomStickyColor } from "../services/create-sticky-note.service";

interface CreateStickyNoteState {
    isCreating: boolean;
}

const initialState: CreateStickyNoteState = {
    isCreating: false,
};

const state = writable<CreateStickyNoteState>({ ...initialState });

export const isCreating = derived(state, (s) => s.isCreating);

/**
 * Create a new quick note with a random color and the given temp id.
 * The note is appended optimistically to the board store, then synced.
 */
export async function createQuickNote(customId: string): Promise<string> {
    const color = randomStickyColor();
    state.set({ isCreating: true });
    try {
        await createStickyNoteStore().createNoteAndSync(color, customId);
    } finally {
        state.set({ ...initialState });
    }
    return color;
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetCreateStickyNoteStore(): void {
    state.set({ ...initialState });
}

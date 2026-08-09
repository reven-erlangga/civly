import { derived, get, writable } from "svelte/store";
import type { Project } from "../../shared/types/project.type";
import { deleteProjectRemote } from "../services/remove-project.service";

interface RemoveProjectState {
    target: Project | null;
    open: boolean;
    deleting: boolean;
    error: string;
}

const initialState: RemoveProjectState = {
    target: null,
    open: false,
    deleting: false,
    error: "",
};

const state = writable<RemoveProjectState>({ ...initialState });

export const removeTarget = derived(state, (s) => s.target);
export const removeOpen = derived(state, (s) => s.open);
export const removeDeleting = derived(state, (s) => s.deleting);
export const removeError = derived(state, (s) => s.error);

/** Open the delete confirmation modal for a project. */
export function openConfirmDelete(project: Project): void {
    state.set({ target: project, open: true, deleting: false, error: "" });
}

export function closeConfirmDelete(): void {
    state.set({ ...initialState });
}

/**
 * Confirm deletion of the currently targeted project.
 * Returns true when the project was successfully removed.
 */
export async function confirmDelete(): Promise<boolean> {
    const target = get(state).target;
    if (!target) return false;
    state.update((s) => ({ ...s, deleting: true, error: "" }));
    try {
        const ok = await deleteProjectRemote(target.id);
        state.set({ ...initialState });
        return ok;
    } catch (error: any) {
        state.update((s) => ({
            ...s,
            deleting: false,
            error: error?.message || "Gagal menghapus proyek.",
        }));
        return false;
    }
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetRemoveProjectStore(): void {
    state.set({ ...initialState });
}

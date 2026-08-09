import { writable, derived } from "svelte/store";
import type { TrashItem, TrashState } from "../types/trash.type";

const initialState: TrashState = {
    items: [],
    isLoading: false,
    error: null,
};

function createTrashStore() {
    const { subscribe, set, update } = writable<TrashState>(initialState);

    return {
        subscribe,
        set,
        update,
        setItems(items: TrashItem[]) {
            update((state) => ({ ...state, items }));
        },
        removeItem(id: string) {
            update((state) => ({ ...state, items: state.items.filter((i) => i.id !== id) }));
        },
        setLoading(loading: boolean) {
            update((state) => ({ ...state, isLoading: loading }));
        },
        setError(error: string | null) {
            update((state) => ({ ...state, error }));
        },
        reset() { set(initialState); },
    };
}

export const trashStore = createTrashStore();
export const trashItems = derived(trashStore, ($store) => $store.items);

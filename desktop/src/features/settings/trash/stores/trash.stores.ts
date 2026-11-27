import { writable, derived } from "svelte/store";
import type { TrashItem, TrashState } from "../types/trash.type";
import { fetchTrashItems, restoreItem, permanentDelete } from "../services/trash.service";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { askConfirm } from "$lib/stores/confirm/confirm.svelte";
import { t } from "$lib/utils/i18n";

const initialState: TrashState = {
    items: [],
    isLoading: false,
    isBusy: false,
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

        async loadTrash() {
            update((s) => ({ ...s, isLoading: true, error: null }));
            try {
                const items = await fetchTrashItems(resolveServerUrl());
                update((s) => ({ ...s, items }));
            } catch (e: any) {
                update((s) => ({ ...s, error: e?.message || "Gagal memuat item trash." }));
            } finally {
                update((s) => ({ ...s, isLoading: false }));
            }
        },

        async restoreTrashItem(id: string) {
            update((s) => ({ ...s, isBusy: true }));
            try {
                await restoreItem(resolveServerUrl(), id);
                update((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }));
            } catch (e: any) {
                update((s) => ({ ...s, error: e?.message || "Gagal memulihkan item." }));
            } finally {
                update((s) => ({ ...s, isBusy: false }));
            }
        },

        async deleteTrashItemPermanently(id: string) {
            if (!(await askConfirm(t('trash.confirmPermanentDelete')))) return;
            update((s) => ({ ...s, isBusy: true }));
            try {
                await permanentDelete(resolveServerUrl(), id);
                update((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }));
            } catch (e: any) {
                update((s) => ({ ...s, error: e?.message || "Gagal menghapus item." }));
            } finally {
                update((s) => ({ ...s, isBusy: false }));
            }
        },

        emptyTrash(items: TrashItem[]) {
            items.forEach((item) => this.deleteTrashItemPermanently(item.id));
        },
    };

    function setItems(items: TrashItem[]) {
        update((state) => ({ ...state, items }));
    }
}

export const trashStore = createTrashStore();
export const trashItems = derived(trashStore, ($store) => $store.items);

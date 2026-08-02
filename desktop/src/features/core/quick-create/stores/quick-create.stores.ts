import { writable } from "svelte/store";
import type { QuickAction, QuickCreateState } from "../types/quick-create.type";

const defaultActions: QuickAction[] = [
    { id: "create-ticket", label: "Buat Tiket", icon: "m-ticket", description: "Buka form tiket baru", path: "/maintenance", shortcut: "T" },
    { id: "create-company", label: "Tambah Perusahaan", icon: "m-box", description: "Daftarkan perusahaan baru", path: "/companies", shortcut: "C" },
    { id: "create-project", label: "Buat Proyek", icon: "m-project", description: "Mulai proyek konstruksi baru", path: "/projects", shortcut: "P" },
];

const initialState: QuickCreateState = {
    isOpen: false,
    actions: defaultActions,
    recentActions: [],
};

function createQuickCreateStore() {
    const { subscribe, set, update } = writable<QuickCreateState>(initialState);

    return {
        subscribe,
        set,
        update,
        toggle() {
            update((state) => ({ ...state, isOpen: !state.isOpen }));
        },
        open() {
            update((state) => ({ ...state, isOpen: true }));
        },
        close() {
            update((state) => ({ ...state, isOpen: false }));
        },
        addRecentAction(actionId: string) {
            update((state) => ({
                ...state,
                recentActions: [actionId, ...state.recentActions.filter((id) => id !== actionId)].slice(0, 5),
            }));
        },
    };
}

export const quickCreateStore = createQuickCreateStore();

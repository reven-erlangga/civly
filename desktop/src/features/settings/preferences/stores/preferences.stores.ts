import { writable, derived } from "svelte/store";
import type { UserPreferences, PreferencesState } from "../types/preferences.type";

const defaultPreferences: UserPreferences = {
    language: "id",
    theme: "system",
    fontSize: "medium",
    notifications: true,
};

const initialState: PreferencesState = {
    preferences: defaultPreferences,
    isLoading: false,
    error: null,
};

function createPreferencesStore() {
    const { subscribe, set, update } = writable<PreferencesState>(initialState);

    return {
        subscribe,
        set,
        update,
        setPreferences(preferences: UserPreferences) {
            update((state) => ({ ...state, preferences }));
        },
        setLoading(loading: boolean) {
            update((state) => ({ ...state, isLoading: loading }));
        },
        setError(error: string | null) {
            update((state) => ({ ...state, error }));
        },
        reset() {
            set(initialState);
        },
    };
}

export const preferencesStore = createPreferencesStore();
export const userPreferences = derived(preferencesStore, ($store) => $store.preferences);
export const preferencesLoading = derived(preferencesStore, ($store) => $store.isLoading);

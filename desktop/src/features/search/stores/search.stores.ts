import { writable, derived } from "svelte/store";
import type { SearchResult, SearchState } from "../types/search.type";

const initialState: SearchState = {
    query: "",
    results: [],
    isSearching: false,
    recentSearches: [],
    error: null,
};

function createSearchStore() {
    const { subscribe, set, update } = writable<SearchState>(initialState);

    return {
        subscribe,
        set,
        update,
        setQuery(query: string) {
            update((state) => ({ ...state, query }));
        },
        setResults(results: SearchResult[]) {
            update((state) => ({ ...state, results }));
        },
        setSearching(searching: boolean) {
            update((state) => ({ ...state, isSearching: searching }));
        },
        addRecentSearch(query: string) {
            update((state) => ({
                ...state,
                recentSearches: [query, ...state.recentSearches.filter((q) => q !== query)].slice(0, 10),
            }));
        },
        setError(error: string | null) {
            update((state) => ({ ...state, error }));
        },
        reset() {
            set(initialState);
        },
    };
}

export const searchStore = createSearchStore();
export const searchResults = derived(searchStore, ($store) => $store.results);
export const isSearching = derived(searchStore, ($store) => $store.isSearching);

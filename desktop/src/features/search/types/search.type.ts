export interface SearchResult {
    id: string;
    type: "company" | "project" | "ticket" | "procurement" | "document" | "event";
    title: string;
    subtitle?: string;
    description?: string;
    url?: string;
    score?: number;
}

export interface SmartSearchInput {
    query: string;
    limit?: number;
    types?: string[];
}

export interface SmartSearchQueryData {
    smartSearch: SearchResult[];
}

export interface SearchState {
    query: string;
    results: SearchResult[];
    isSearching: boolean;
    recentSearches: string[];
    error: string | null;
}

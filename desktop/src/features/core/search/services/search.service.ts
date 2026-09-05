import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders } from "@shared/utils/sync.util";
import { SMART_SEARCH_QUERY } from "../graphql/smart-search.graphql";

export interface SearchResult {
    id: string;
    title: string;
    subtitle?: string | null;
    category: string;
    icon: string;
    path: string;
}

interface SmartSearchQueryData {
    smartSearch: SearchResult[];
}

interface SmartSearchInput {
    query: string;
    limitPerCategory?: number;
}

export async function fetchSmartSearch(
    serverUrl: string,
    query: string,
    limitPerCategory: number = 5
): Promise<SearchResult[]> {
    if (!serverUrl || query.length < 2) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<SmartSearchQueryData>({
            query: SMART_SEARCH_QUERY,
            variables: { input: { query, limitPerCategory } },
            fetchPolicy: "network-only",
            context: { headers },
        });
        return result.data?.smartSearch ?? [];
    } catch {
        return [];
    }
}

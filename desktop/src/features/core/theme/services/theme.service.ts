import { formatGraphqlUrl } from "@shared/utils/sync/format.util";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { GET_THEME_QUERY, UPDATE_THEME_MUTATION } from "../graphql/theme.graphql";

export async function fetchTheme(serverUrl: string): Promise<string> {
    if (!serverUrl) return "system";
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    const { data } = await client.query({ query: GET_THEME_QUERY, fetchPolicy: "network-only" });
    return data.theme?.mode ?? "system";
}

export async function updateThemeMode(serverUrl: string, theme: string): Promise<void> {
    if (!serverUrl) return;
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    await client.mutate({ mutation: UPDATE_THEME_MUTATION, variables: { theme } });
}

import type { UserPreferences, UpdatePreferencesMutationData } from "../types/preferences.type";
import { t } from "$lib/utils/i18n";
import { formatGraphqlUrl } from "@shared/utils/sync/format.util";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { GET_PREFERENCES_QUERY, UPDATE_PREFERENCES_MUTATION } from "../graphql/preferences.graphql";

export async function fetchPreferences(serverUrl: string): Promise<UserPreferences> {
    if (!serverUrl) throw new Error(t('common.serverUrlRequired'));
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    const { data } = await client.query<{ preferences: UserPreferences }>({
        query: GET_PREFERENCES_QUERY,
        fetchPolicy: "network-only",
    });
    return data!.preferences;
}

export async function updatePreferences(
    serverUrl: string,
    input: Partial<UserPreferences>,
): Promise<UserPreferences> {
    if (!serverUrl) throw new Error(t('common.serverUrlRequired'));
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    const { data } = await client.mutate<UpdatePreferencesMutationData>({
        mutation: UPDATE_PREFERENCES_MUTATION,
        variables: { input },
    });
    return data!.updatePreferences;
}

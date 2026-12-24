import type { TrashItem } from "../types/trash.type";
import { t } from "$lib/utils/i18n";
import { formatGraphqlUrl } from "@shared/utils/sync/format.util";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { LIST_TRASH_QUERY, RESTORE_FROM_TRASH_MUTATION, PERMANENTLY_DELETE_MUTATION } from "../graphql/trash.graphql";

export async function fetchTrashItems(serverUrl: string): Promise<TrashItem[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    const { data } = await client.query<{ trashItems: TrashItem[] }>({ query: LIST_TRASH_QUERY, fetchPolicy: "network-only" });
    return data?.trashItems ?? [];
}

export async function restoreItem(serverUrl: string, id: string): Promise<void> {
    if (!serverUrl || !id) throw new Error(t('common.serverUrlAndIdRequired'));
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    await client.mutate({ mutation: RESTORE_FROM_TRASH_MUTATION, variables: { id } });
}

export async function permanentDelete(serverUrl: string, id: string): Promise<void> {
    if (!serverUrl || !id) throw new Error(t('common.serverUrlAndIdRequired'));
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    await client.mutate({ mutation: PERMANENTLY_DELETE_MUTATION, variables: { id } });
}

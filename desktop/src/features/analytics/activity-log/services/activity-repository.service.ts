import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import {
    formatGraphqlUrl,
    getDeviceHeaders,
} from "@shared/utils/sync.util";
import { LIST_ACTIVITIES_QUERY } from "../graphql/list-activities.graphql";
import type {
    Activity,
    ListActivitiesQueryData,
    ListActivitiesQueryVariables,
} from "../types/activity.type";

function normalizeError(error: unknown, endpoint: string): Error {
    if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (
            msg.includes("failed to fetch") ||
            msg.includes("networkerror") ||
            msg.includes("network error") ||
            msg.includes("load error")
        ) {
            return new Error(
                `Tidak dapat terhubung ke server (${endpoint}). Pastikan server backend sudah berjalan.`,
            );
        }
        return error;
    }
    return new Error(String(error));
}

export async function fetchActivities(
    serverUrl: string,
    limit?: number,
    offset?: number,
): Promise<Activity[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<ListActivitiesQueryData, ListActivitiesQueryVariables>({
            query: LIST_ACTIVITIES_QUERY,
            variables: { limit, offset },
            fetchPolicy: "network-only",
            context: { headers },
        });

        return result.data?.allActivities ?? [];
    } catch (error) {
        throw normalizeError(error, endpoint);
    }
}

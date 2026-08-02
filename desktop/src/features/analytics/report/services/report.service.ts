import type { SystemMetrics, LatencyRecord } from "../types/report.type";
import { formatGraphqlUrl } from "@shared/utils/sync/format.util";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { GET_SYSTEM_METRICS_QUERY, GET_LATENCY_HISTORY_QUERY } from "../graphql/report.graphql";

export async function fetchSystemMetrics(serverUrl: string): Promise<SystemMetrics> {
    if (!serverUrl) throw new Error("URL Server wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    const { data } = await client.query({ query: GET_SYSTEM_METRICS_QUERY, fetchPolicy: "network-only" });
    return data.systemMetrics;
}

export async function fetchLatencyHistory(serverUrl: string, limit?: number): Promise<LatencyRecord[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    const { data } = await client.query({ query: GET_LATENCY_HISTORY_QUERY, variables: { limit }, fetchPolicy: "network-only" });
    return data.latencyHistory ?? [];
}

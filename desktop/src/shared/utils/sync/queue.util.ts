import { invoke } from "@tauri-apps/api/core";
import { getApolloClient } from "../../graphql/apollo-client.graphql";
import { getDeviceHeaders } from "./fingerprint.util";
import { formatGraphqlUrl } from "./format.util";
import { getRefreshToken, saveSession, clearSession } from "./session.util";
import { lookupSyncMutation } from "./registry.util";
import type { DocumentNode } from "graphql";

export async function syncMutation<TData = Record<string, any>>(
    mutation: DocumentNode,
    variables: Record<string, any>,
    entityType: string,
    action: string,
    serverUrl: string,
): Promise<{ success: boolean; data?: TData; error?: string }> {
    const stringifiedPayload = JSON.stringify(variables);
    await invoke("queue_offline_data", { entityType, action, payload: stringifiedPayload });
    await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "pending", errorMessage: null }).catch(console.error);

    if (serverUrl && typeof navigator !== "undefined" && navigator.onLine) {
        try {
            let headers = await getDeviceHeaders();
            let graphqlUrl = formatGraphqlUrl(serverUrl);
            let client = getApolloClient(graphqlUrl, headers);

            try {
                const result = await client.mutate<TData>({ mutation, variables, context: { headers } });
                await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "success", errorMessage: null }).catch(console.error);
                return { success: true, data: result.data };
            } catch (err: any) {
                const isExpired = err.graphQLErrors?.some((e: any) => e.extensions?.code === "TOKEN_EXPIRED") ||
                    (err.message && err.message.includes("TOKEN_EXPIRED"));

                if (isExpired) {
                    const refreshToken = await getRefreshToken();
                    if (refreshToken) {
                        const { REFRESH_LICENSE_TOKEN_MUTATION } = await import("../../../features/activation/graphql/activate-license.graphql");
                        const refreshResult = await client.mutate<any>({
                            mutation: REFRESH_LICENSE_TOKEN_MUTATION,
                            variables: { refreshToken },
                            context: { headers }
                        });

                        const refData = refreshResult.data?.refreshLicenseToken;
                        if (refData?.status === "success") {
                            await saveSession(refData.accessToken, refData.refreshToken, refData.expiresIn);
                            headers = await getDeviceHeaders();
                            client = getApolloClient(graphqlUrl, headers);
                            const retryResult = await client.mutate<TData>({ mutation, variables, context: { headers } });
                            await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "success", errorMessage: null }).catch(console.error);
                            return { success: true, data: retryResult.data };
                        } else {
                            await clearSession();
                        }
                    }
                }

                await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "failed", errorMessage: err.message || String(err) }).catch(console.error);
                return { success: false, error: err instanceof Error ? err.message : String(err) };
            }
        } catch (err) {
            await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "failed", errorMessage: err instanceof Error ? err.message : String(err) }).catch(console.error);
            return { success: false, error: err instanceof Error ? err.message : String(err) };
        }
    }

    return { success: true };
}

export async function enqueueAndSync(entityType: string, action: string, payload: object, serverUrl: string) {
    const stringifiedPayload = JSON.stringify(payload);
    await invoke("queue_offline_data", { entityType, action, payload: stringifiedPayload });
    await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "pending", errorMessage: null }).catch(console.error);

    if (serverUrl && navigator.onLine) {
        processSyncQueue(serverUrl).catch(() => {});
    }
}

export async function processSyncQueue(serverUrl: string): Promise<void> {
    if (!serverUrl || typeof navigator === "undefined" || !navigator.onLine) return;

    const headers = await getDeviceHeaders();
    const graphqlUrl = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(graphqlUrl, headers);

    while (true) {
        const item: { id: number; entity_type: string; action: string; payload: string } | null = await invoke("pop_sync_queue");
        if (!item) break;

        try {
            const mutation = lookupSyncMutation(item.entity_type, item.action);
            if (!mutation) continue;

            await client.mutate({ mutation, variables: JSON.parse(item.payload), context: { headers } });
            await markEntityStored(item.entity_type, item.payload);
            await invoke("add_sync_history", { entityType: item.entity_type, action: item.action, payload: item.payload, status: "success", errorMessage: null }).catch(console.error);
        } catch (err: any) {
            console.error(`Sync failed for ${item.entity_type}:${item.action}`, err);
            await invoke("add_sync_history", { entityType: item.entity_type, action: item.action, payload: item.payload, status: "failed", errorMessage: err.message || String(err) }).catch(console.error);
            await invoke("queue_offline_data", { entityType: item.entity_type, action: item.action, payload: item.payload });
            break;
        }
    }
}

export function startSyncListener(getServerUrl: () => string) {
    if (typeof window === "undefined") return;
    window.addEventListener("online", () => { processSyncQueue(getServerUrl()); });
}

async function markEntityStored(entityType: string, payload: string) {
    try {
        const data = JSON.parse(payload);
        const id = data.id || data.company_id;
        if (!id) return;
        if (entityType === "company") {
            await invoke("mark_company_stored", { id });
        }
    } catch (err) {
        console.error(`Failed to mark ${entityType} as stored:`, err);
    }
}

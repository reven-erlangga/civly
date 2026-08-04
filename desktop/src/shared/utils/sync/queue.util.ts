import { invoke } from "@tauri-apps/api/core";
import { getApolloClient } from "../../graphql/apollo-client.graphql";
import { getDeviceHeaders } from "./fingerprint.util";
import { formatGraphqlUrl } from "./format.util";
import { getRefreshToken, saveSession, clearSession } from "./session.util";
import { lookupSyncMutation } from "./registry.util";
import type { DocumentNode } from "graphql";

function generateIdempotencyKey(entityType: string, action: string, payload: string): string {
    // Generate a deterministic key from entity type + action + payload hash
    // This ensures the same mutation with same data gets the same key
    let hash = 0;
    const str = `${entityType}:${action}:${payload}`;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0; // Convert to 32bit integer
    }
    return `civly-${entityType}-${action}-${Math.abs(hash).toString(36)}`;
}

export async function syncMutation<TData = Record<string, any>>(
    mutation: DocumentNode,
    variables: Record<string, any>,
    entityType: string,
    action: string,
    serverUrl: string,
): Promise<{ success: boolean; data?: TData; error?: string }> {
    const stringifiedPayload = JSON.stringify(variables);
    const idempotencyKey = generateIdempotencyKey(entityType, action, stringifiedPayload);

    // Save to local queue FIRST — data always persisted locally before attempting sync
    // This ensures data survives app restart even if sync fails
    await invoke("queue_offline_data", { entityType, action, payload: stringifiedPayload }).catch(console.error);

    // Try online sync if connected
    if (serverUrl && typeof navigator !== "undefined" && navigator.onLine) {
        try {
            let headers = await getDeviceHeaders();
            headers["Idempotency-Key"] = idempotencyKey;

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
                        const { REFRESH_LICENSE_TOKEN_MUTATION } = await import("../../../features/auth/activation/graphql/activate-license.graphql");
                        const refreshResult = await client.mutate<any>({
                            mutation: REFRESH_LICENSE_TOKEN_MUTATION,
                            variables: { refreshToken },
                            context: { headers }
                        });

                        const refData = refreshResult.data?.refreshLicenseToken;
                        if (refData?.status === "success") {
                            await saveSession(refData.accessToken, refData.refreshToken, refData.expiresIn);
                            headers = await getDeviceHeaders();
                            headers["Idempotency-Key"] = idempotencyKey;
                            client = getApolloClient(graphqlUrl, headers);
                            const retryResult = await client.mutate<TData>({ mutation, variables, context: { headers } });
                            await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "success", errorMessage: null }).catch(console.error);
                            return { success: true, data: retryResult.data };
                        } else {
                            await clearSession();
                        }
                    }
                }

                // Sync failed — data already queued locally, leave for processSyncQueue retry
                await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "failed", errorMessage: err.message || String(err) }).catch(console.error);
                return { success: false, error: err instanceof Error ? err.message : String(err) };
            }
        } catch (err) {
            // Error before Apollo call — data already queued locally
            await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "failed", errorMessage: err instanceof Error ? err.message : String(err) }).catch(console.error);
            return { success: false, error: err instanceof Error ? err.message : String(err) };
        }
    }

    // Offline — data already queued, mark as pending
    await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "pending", errorMessage: null }).catch(console.error);
    return { success: true };
}

export async function enqueueAndSync(entityType: string, action: string, payload: object, serverUrl: string) {
    const stringifiedPayload = JSON.stringify(payload);
    
    // Always save to local queue FIRST
    await invoke("queue_offline_data", { entityType, action, payload: stringifiedPayload }).catch(console.error);
    await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "pending", errorMessage: null }).catch(console.error);
    
    // Then try to sync if online
    if (serverUrl && typeof navigator !== "undefined" && navigator.onLine) {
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

            // Generate idempotency key for queue-processed mutations
            const idempotencyKey = generateIdempotencyKey(item.entity_type, item.action, item.payload);
            const itemHeaders = { ...headers, "Idempotency-Key": idempotencyKey };

            await client.mutate({ mutation, variables: JSON.parse(item.payload), context: { headers: itemHeaders } });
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
        const id = data.id || data.input?.id || data.company_id || data.ticketId;
        if (!id) return;
        switch (entityType) {
            case "company":
                await invoke("mark_company_stored", { id }).catch(() => {});
                break;
            case "procurement":
                await invoke("mark_procurement_stored", { id }).catch(() => {});
                break;
            case "sticky_note":
                await invoke("mark_sticky_note_stored", { id }).catch(() => {});
                break;
            case "event":
                await invoke("mark_event_stored", { id }).catch(() => {});
                break;
            default:
                console.warn(`No mark_stored handler for entityType: ${entityType}`);
        }
    } catch (err) {
        console.error(`Failed to mark ${entityType} as stored:`, err);
    }
}

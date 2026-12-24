import { invoke } from "@tauri-apps/api/core";
import { t } from "$lib/utils/i18n";
import { getDeviceHeaders } from "./fingerprint.util";
import { formatGraphqlUrl } from "./format.util";
import { lookupSyncMutation } from "./registry.util";
import type { DocumentNode } from "graphql";

/**
 * Apollo (≈190 KB minified with graphql) is only needed once a mutation is
 * actually sent online. Importing it statically here put it on the startup
 * path of every user, including Basic tier and offline sessions.
 */
async function loadApollo() {
    return (await import("../../graphql/apollo-client.graphql")).getApolloClient;
}

export interface SyncGate {
    /** Subscription tier may sync online; Basic/unlicensed stays local-only. */
    canSyncOnline(serverUrl: string): boolean;
}

export function defaultGate(): SyncGate {
    return {
        canSyncOnline: (serverUrl: string) => {
            if (!serverUrl || typeof navigator === "undefined" || !navigator.onLine) return false;
            if (typeof window === "undefined" || typeof localStorage === "undefined") return !!serverUrl;
            // PRD Tier Gating: only `subscription` tier syncs; default Basic = local only.
            const tier = localStorage.getItem("pref_license_tier");
            if (!tier) return false;
            return tier === "subscription";
        },
    };
}

export function generateIdempotencyKey(): string {
    // PRD: UUID v4 persisten per mutasi. crypto.randomUUID when available.
    try {
        const c = (globalThis as any)?.crypto;
        if (c?.randomUUID) return c.randomUUID();
    } catch {}
    // Fallback UUID v4
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
        const r = (Math.random() * 16) | 0;
        const v = ch === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

export function backoffMs(retryCount: number): number {
    // Exponential retry, capped at 60s: 1s, 2s, 4s, ...
    return Math.min(60_000, 1000 * 2 ** Math.max(0, retryCount));
}

async function refreshAuthToken(): Promise<boolean> {
    // Best-effort refresh; resolved by app's activation service when present.
    try {
        await invoke("refresh_auth_token").catch(() => Promise.reject(new Error("no refresh command")));
        return true;
    } catch {
        return false;
    }
}

function isTokenExpired(err: any): boolean {
    const msg = String(err?.message ?? err ?? "");
    return /TOKEN_EXPIRED|UNAUTHENTICATED|401|jwt expired/i.test(msg);
}

export async function syncMutation<TData = Record<string, any>>(
    mutation: DocumentNode,
    variables: Record<string, any>,
    entityType: string,
    action: string,
    serverUrl: string,
    gate: SyncGate = defaultGate(),
): Promise<{ success: boolean; data?: TData; error?: string; idempotencyKey?: string }> {
    const stringifiedPayload = JSON.stringify(variables);
    const idempotencyKey = generateIdempotencyKey();

    // Local-first: persist to queue BEFORE any network attempt (<50ms path).
    await invoke("queue_offline_data", { entityType, action, payload: stringifiedPayload, idempotencyKey }).catch(console.error);

    if (!gate.canSyncOnline(serverUrl)) {
        await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "pending", errorMessage: null }).catch(console.error);
        return { success: true, idempotencyKey };
    }

    try {
        let headers = await getDeviceHeaders();
        headers["Idempotency-Key"] = idempotencyKey;

        let graphqlUrl = formatGraphqlUrl(serverUrl);
        const getApolloClient = await loadApollo();
        let client = getApolloClient(graphqlUrl, headers);

        try {
            const result = await client.mutate<TData>({ mutation, variables, context: { headers } });
            await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "success", errorMessage: null }).catch(console.error);
            return { success: true, data: result.data, idempotencyKey };
        } catch (err: any) {
            if (isTokenExpired(err)) {
                const refreshed = await refreshAuthToken();
                if (refreshed) {
                    try {
                        const retry = await client.mutate<TData>({ mutation, variables, context: { headers } });
                        await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "success", errorMessage: null }).catch(console.error);
                        return { success: true, data: retry.data, idempotencyKey };
                    } catch (retryErr: any) {
                        await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "failed", errorMessage: retryErr.message || String(retryErr) }).catch(console.error);
                        return { success: false, error: String(retryErr?.message ?? retryErr), idempotencyKey };
                    }
                }
            }
            await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "failed", errorMessage: err.message || String(err) }).catch(console.error);
            return { success: false, error: err instanceof Error ? err.message : String(err), idempotencyKey };
        }
    } catch (err) {
        await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "failed", errorMessage: err instanceof Error ? err.message : String(err) }).catch(console.error);
        return { success: false, error: err instanceof Error ? err.message : String(err), idempotencyKey };
    }
}

export async function enqueueAndSync(
    entityType: string,
    action: string,
    payload: object,
    serverUrl: string,
    gate: SyncGate = defaultGate(),
) {
    const stringifiedPayload = JSON.stringify(payload);
    const idempotencyKey = generateIdempotencyKey();

    await invoke("queue_offline_data", { entityType, action, payload: stringifiedPayload, idempotencyKey }).catch(console.error);
    await invoke("add_sync_history", { entityType, action, payload: stringifiedPayload, status: "pending", errorMessage: null }).catch(console.error);

    if (gate.canSyncOnline(serverUrl)) {
        processSyncQueue(serverUrl, gate).catch(() => {});
    }
}

export async function processSyncQueue(serverUrl: string, gate: SyncGate = defaultGate()): Promise<void> {
    if (!gate.canSyncOnline(serverUrl)) return;

    const headers = await getDeviceHeaders();
    const graphqlUrl = formatGraphqlUrl(serverUrl);
    const getApolloClient = await loadApollo();
    const client = getApolloClient(graphqlUrl, headers);

    while (true) {
        const item: { id: number; entity_type: string; action: string; payload: string; idempotency_key: string; retry_count: number } | null = await invoke("pop_sync_queue");
        if (!item) break;

        try {
            // Attachments upload via REST, not the GraphQL mutation registry.
            if (item.entity_type === "attachment" && item.action === "upload") {
                await uploadQueuedAttachment(item, serverUrl, headers);
                await invoke("mark_sync_synced", { id: item.id }).catch(console.error);
                await invoke("add_sync_history", { entityType: item.entity_type, action: item.action, payload: item.payload, status: "success", errorMessage: null }).catch(console.error);
                continue;
            }

            const mutation = lookupSyncMutation(item.entity_type, item.action);
            if (!mutation) {
                // Unknown entity: drop to avoid poison queue, keep history.
                await invoke("mark_sync_synced", { id: item.id }).catch(console.error);
                continue;
            }

            const key = item.idempotency_key || generateIdempotencyKey();
            const itemHeaders = { ...headers, "Idempotency-Key": key };
            const variables = JSON.parse(item.payload);

            await client.mutate({ mutation, variables, context: { headers: itemHeaders } });
            await markEntityStored(item.entity_type, variables);
            await invoke("mark_sync_synced", { id: item.id }).catch(console.error);
            await invoke("add_sync_history", { entityType: item.entity_type, action: item.action, payload: item.payload, status: "success", errorMessage: null }).catch(console.error);
        } catch (err: any) {
            console.error(`Sync failed for ${item.entity_type}:${item.action}`, err);
            if (isTokenExpired(err)) {
                const refreshed = await refreshAuthToken();
                if (refreshed) continue; // retry same item (still `processing`) with new token
                await invoke("mark_sync_failed", { id: item.id, errorMessage: "TOKEN_EXPIRED" }).catch(console.error);
                break; // hold queue until token refreshed
            }
            await invoke("mark_sync_failed", { id: item.id, errorMessage: err.message || String(err) }).catch(console.error);
            await invoke("add_sync_history", { entityType: item.entity_type, action: item.action, payload: item.payload, status: "failed", errorMessage: err.message || String(err) }).catch(console.error);
            // Flaky network: stop drain; next `online` event resumes with same key (idempotent).
            break;
        }
    }
}

export function startSyncListener(getServerUrl: () => string, gate: SyncGate = defaultGate()) {
    if (typeof window === "undefined") return;
    window.addEventListener("online", () => { processSyncQueue(getServerUrl(), gate); });
}

/** FR-2: simpan file offline ke $APP_DATA/attachments, kembalikan path lokal + queue pending_upload. */
export async function saveAttachmentOffline(
    fileName: string,
    base64Content?: string,
    textContent?: string,
    procurementId?: string,
): Promise<{ path: string; idempotencyKey: string }> {
    const path = await invoke<string>("save_attachment_local", { fileName, base64Content: base64Content ?? null, textContent: textContent ?? null });
    const idempotencyKey = generateIdempotencyKey();
    await invoke("queue_offline_data", {
        entityType: "attachment",
        action: "upload",
        payload: JSON.stringify({ fileName, localPath: path, procurementId: procurementId ?? null, pending_upload: true }),
        idempotencyKey,
    }).catch(console.error);
    return { path, idempotencyKey };
}

/** Upload a queued attachment via REST /api/upload (needs the owning procurement). */
async function uploadQueuedAttachment(
    item: { payload: string; idempotency_key: string },
    serverUrl: string,
    headers: Record<string, string>,
): Promise<void> {
    const { fileName, localPath, procurementId } = JSON.parse(item.payload);
    if (!procurementId) throw new Error(t('sync.queuedAttachmentNoTarget'));
    const base64 = await invoke<string>("read_attachment_local", { path: localPath });
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const form = new FormData();
    form.append("procurement_id", procurementId);
    form.append("file", new Blob([bytes]), fileName);
    const baseUrl = serverUrl.replace(/\/graphql\/?$/, "").replace(/\/+$/, "");
    const resp = await fetch(`${baseUrl}/api/upload`, {
        method: "POST",
        body: form,
        headers: { ...headers, "Idempotency-Key": item.idempotency_key || generateIdempotencyKey() },
    });
    if (!resp.ok) throw new Error(`${t('sync.uploadFailedHttp', { status: String(resp.status) })} ${await resp.text().catch(() => "")}`);
}

async function markEntityStored(entityType: string, variables: Record<string, any>) {
    try {
        const id = variables.id || variables.input?.id || variables.company_id;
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

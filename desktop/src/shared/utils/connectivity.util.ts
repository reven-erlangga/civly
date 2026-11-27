import { uiState } from "$lib/stores/ui/ui.svelte";

/**
 * Connectivity check for the configured backend.
 *
 * Auth/licensing was removed, so the only thing that determines whether
 * online features (sync, upload, backup, banner, etc.) are usable is whether
 * the configured backend URL actually responds. This util pings the backend
 * and flips `uiState.isBackendConnected`.
 */

const PING_TIMEOUT_MS = 4000;

function buildHealthUrl(serverUrl: string): string {
    try {
        const url = new URL(serverUrl);
        // Reuse the server origin (strip any existing path). The backend
        // exposes `GET /api/health` as its connectivity check.
        return `${url.origin}/api/health`;
    } catch {
        return "";
    }
}

/**
 * Ping the backend `/api/health` endpoint (or the GraphQL URL as a fallback)
 * and return whether it responded.
 */
export async function pingBackend(
    serverUrl: string,
    timeoutMs: number = PING_TIMEOUT_MS,
): Promise<boolean> {
    const url = buildHealthUrl(serverUrl) || serverUrl;
    if (!url) return false;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            method: "GET",
            signal: controller.signal,
            headers: { Accept: "application/json" },
        });
        return res.ok;
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Update `uiState.isBackendConnected` based on a live ping of the configured
 * server. Non-blocking; safe to call at boot and whenever the server URL or
 * online status changes.
 */
export async function refreshBackendConnection(): Promise<boolean> {
    const serverUrl = uiState.serverUrl?.trim();
    if (!serverUrl || typeof navigator === "undefined" || !navigator.onLine) {
        uiState.setBackendConnected(false);
        return false;
    }
    const connected = await pingBackend(serverUrl);
    uiState.setBackendConnected(connected);
    return connected;
}

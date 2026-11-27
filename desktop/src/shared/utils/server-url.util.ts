import { uiState } from "$lib/stores/ui/ui.svelte";

/**
 * Resolve the backend GraphQL URL from the configured server URL.
 *
 * Defaults to the local dev fallback when the server is not configured yet.
 * Pass `{ strict: true }` to throw a clear, actionable error instead so the UI
 * can guide the user (used by the backup store's load flow).
 */
export function resolveServerUrl(options?: { strict?: boolean }): string {
    const url = uiState.serverUrl?.trim();
    if (options?.strict) {
        if (!url) {
            throw new Error(
                "Server backend belum dikonfigurasi. Buka Settings untuk mengatur alamat server.",
            );
        }
        return url;
    }
    return url || "http://127.0.0.1:8080/graphql";
}

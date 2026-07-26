import { derived, writable } from "svelte/store";
import { heartbeatLicense } from "../services/activation-repository.service";
import type { BaseResponse } from "../../../shared/type/response.type";
import { uiState } from "$lib/stores/ui.svelte";

interface HeartbeatMeta {
    loading: boolean;
    message: string;
    status: "idle" | "checking" | "reachable" | "unreachable";
}

interface HeartbeatState {
    serverReachable: boolean;
    isActivated: boolean;
    activationToken: string | null;
    meta: HeartbeatMeta;
    error: string | null;
}

const initialState: HeartbeatState = {
    serverReachable: false,
    isActivated: false,
    activationToken: null,
    meta: { loading: false, message: "", status: "idle" },
    error: null,
};

export function createHeartbeatStore() {
    const state = writable<HeartbeatState>({ ...initialState });

    const serverReachable = derived(state, ($s) => $s.serverReachable);
    const isActivated = derived(state, ($s) => $s.isActivated);
    const meta = derived(state, ($s) => $s.meta);
    const error = derived(state, ($s) => $s.error);

    let pollingTimer: ReturnType<typeof setInterval> | null = null;

    async function checkServer(serverUrl: string): Promise<BaseResponse<boolean>> {
        state.update((s) => ({ ...s, meta: { loading: true, message: "Memeriksa koneksi...", status: "checking" }, error: null }));

        try {
            const result = await heartbeatLicense(serverUrl, "heartbeat-check");
            const reachable = result.success;

            state.update((s) => ({
                ...s,
                serverReachable: reachable,
                meta: {
                    loading: false,
                    message: reachable ? "Server terhubung." : "Server tidak merespon.",
                    status: reachable ? "reachable" : "unreachable",
                },
                error: reachable ? null : `Heartbeat gagal: ${result.status}`,
            }));

            return { data: reachable, meta: { status: reachable ? "success" : "error" } };
        } catch (err: any) {
            state.update((s) => ({
                ...s,
                serverReachable: false,
                meta: { loading: false, message: err.message || "Gagal menghubungi server.", status: "unreachable" },
                error: err.message || "Gagal menghubungi server.",
            }));

            return { data: false, meta: { status: "error" }, errors: [err] };
        }
    }

    function startPolling(intervalMs = 30000) {
        stopPolling();
        const url = uiState.serverUrl;
        if (url) checkServer(url);
        pollingTimer = setInterval(() => {
            const currentUrl = uiState.serverUrl;
            if (currentUrl) checkServer(currentUrl);
        }, intervalMs);
    }

    function stopPolling() {
        if (pollingTimer) {
            clearInterval(pollingTimer);
            pollingTimer = null;
        }
    }

    return {
        state,
        serverReachable,
        isActivated,
        meta,
        error,
        checkServer,
        startPolling,
        stopPolling,
    };
}

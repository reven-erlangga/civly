import { writable, derived } from "svelte/store";
import type { ReportState } from "../types/report.type";

const initialState: ReportState = {
    metrics: null,
    latencyHistory: [],
    isLoading: false,
    error: null,
};

function createReportStore() {
    const { subscribe, set, update } = writable<ReportState>(initialState);

    return {
        subscribe,
        set,
        update,
        setMetrics(metrics: ReportState["metrics"]) {
            update((state) => ({ ...state, metrics }));
        },
        setLatencyHistory(history: ReportState["latencyHistory"]) {
            update((state) => ({ ...state, latencyHistory: history }));
        },
        setLoading(loading: boolean) {
            update((state) => ({ ...state, isLoading: loading }));
        },
        setError(error: string | null) {
            update((state) => ({ ...state, error }));
        },
        reset() { set(initialState); },
    };
}

export const reportStore = createReportStore();
export const systemMetrics = derived(reportStore, ($store) => $store.metrics);

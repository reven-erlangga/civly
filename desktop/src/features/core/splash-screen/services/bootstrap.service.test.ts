import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const summaryLoad = vi.fn().mockResolvedValue({
  companyCount: 0,
  topCompanies: [],
  procurementTotal: 0,
  procurementActive: 0,
  procurementCompleted: 0,
});

vi.mock("$lib/stores/ui/ui.svelte", () => ({
    uiState: { serverUrl: "", isBackendConnected: false, setBackendConnected: vi.fn() },
}));
vi.mock("@shared/services/dashboard-summary.service", () => ({
    loadDashboardSummary: summaryLoad,
}));

const { runBootstrap } = await import("./bootstrap.service");

function flushPromises() {
    return new Promise((r) => setTimeout(r, 0));
}

describe("bootstrap.service runBootstrap", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.unstubAllGlobals();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("loads the dashboard summary once and completes with 100%", async () => {
        const progress: number[] = [];
        let completed = false;

        runBootstrap(
            ({ percent }) => progress.push(percent),
            () => {
                completed = true;
            },
        );

        await flushPromises();
        await new Promise((r) => setTimeout(r, 1100));

        expect(summaryLoad).toHaveBeenCalledTimes(1);
        expect(completed).toBe(true);
        expect(progress[progress.length - 1]).toBe(100);
    });

    it("runs the local summary task while online", async () => {
        const { uiState } = await import("$lib/stores/ui/ui.svelte");
        (uiState as any).serverUrl = "http://localhost:8080/graphql";
        vi.stubGlobal("navigator", { onLine: true });

        let completed = false;
        runBootstrap(() => {}, () => {
            completed = true;
        });

        await new Promise((r) => setTimeout(r, 1100));

        expect(summaryLoad).toHaveBeenCalled();
        expect(completed).toBe(true);
    });

    it("never hangs even if the summary task rejects", async () => {
        summaryLoad.mockRejectedValueOnce(new Error("boom"));

        let completed = false;
        runBootstrap(() => {}, () => {
            completed = true;
        });
        await new Promise((r) => setTimeout(r, 1100));

        expect(completed).toBe(true);
    });
});

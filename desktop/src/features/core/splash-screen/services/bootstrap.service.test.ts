import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock store dependencies + uiState
const companiesLoad = vi.fn().mockResolvedValue(undefined);
const procurementLoadAll = vi.fn().mockResolvedValue(undefined);
const projectsLoad = vi.fn().mockResolvedValue(undefined);

vi.mock("$lib/stores/ui/ui.svelte", () => ({
    uiState: { serverUrl: "", isBackendConnected: false, setBackendConnected: vi.fn() },
}));
vi.mock("$lib/stores/companies/companies.svelte", () => ({
    companiesState: { load: companiesLoad },
}));
vi.mock("../../../management/procurement/read/stores/procurement-fetch.stores", () => ({
    createProcurementFetchStore: () => ({ loadAll: procurementLoadAll }),
}));
vi.mock("../../../management/project/read/stores/project-list.stores", () => ({
    projectListStore: { loadProjects: projectsLoad },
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

    it("runs local tasks and completes with 100%", async () => {
        const progress: number[] = [];
        const { uiState } = await import("$lib/stores/ui/ui.svelte");
        (uiState as any).serverUrl = ""; // offline, no backend tasks

        let completed = false;
        runBootstrap(
            ({ percent }) => progress.push(percent),
            () => { completed = true; },
        );

        await flushPromises();
        // Give the min-display floor + allSettled time to resolve
        await new Promise((r) => setTimeout(r, 1100));

        expect(companiesLoad).toHaveBeenCalled();
        expect(procurementLoadAll).toHaveBeenCalled();
        expect(completed).toBe(true);
        expect(progress[progress.length - 1]).toBe(100);
    });

    it("runs local tasks when online with a configured backend", async () => {
        const { uiState } = await import("$lib/stores/ui/ui.svelte");
        (uiState as any).serverUrl = "http://localhost:8080/graphql";
        vi.stubGlobal("navigator", { onLine: true });

        let completed = false;
        runBootstrap(() => {}, () => { completed = true; });

        await new Promise((r) => setTimeout(r, 1100));

        expect(companiesLoad).toHaveBeenCalled();
        expect(procurementLoadAll).toHaveBeenCalled();
        expect(completed).toBe(true);
    });

    it("never hangs even if a task rejects", async () => {
        companiesLoad.mockRejectedValueOnce(new Error("boom"));
        procurementLoadAll.mockRejectedValueOnce(new Error("boom2"));

        let completed = false;
        runBootstrap(() => {}, () => { completed = true; });
        await new Promise((r) => setTimeout(r, 1100));

        expect(completed).toBe(true);
    });
});

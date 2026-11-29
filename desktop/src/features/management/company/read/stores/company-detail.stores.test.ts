import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockInvoke = vi.hoisted(() => vi.fn());
const mockFetchCompanyById = vi.hoisted(() => vi.fn());
const mockUploadCompanyLogo = vi.hoisted(() => vi.fn());

vi.mock("@tauri-apps/api/core", () => ({
    invoke: (...args: any[]) => mockInvoke(...args),
}));

vi.mock("../../shared/services/company-repository.service", () => ({
    fetchCompanyById: (...args: any[]) => mockFetchCompanyById(...args),
    uploadCompanyLogo: (...args: any[]) => mockUploadCompanyLogo(...args),
}));

vi.mock("$lib/stores/ui/ui.svelte", () => ({
    uiState: { serverUrl: "http://test:8000", isBackendConnected: false },
}));

import {
    loadCompanyLocal,
    syncCompanyRemote,
    saveCompanyLogo,
} from "./company-detail.stores";
import { createCompanyStore, _resetTestInstance } from "./company.stores";
import { uiState } from "$lib/stores/ui/ui.svelte";
import type { Company } from "../../shared/types/company.type";

function makeCompanyFull(overrides: any = {}) {
    return {
        company: { id: "1", name: "Test Corp", code: "TC", status: "active" },
        locations: [],
        contacts: [],
        ...overrides,
    };
}

function makeCompany(overrides: Partial<Company> = {}): Company {
    return { id: "1", name: "Test Corp", ...overrides } as Company;
}

describe("company-detail.stores", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        _resetTestInstance();
        // These tests cover the Tauri IPC path (`invoke` is mocked).
        (window as any).__TAURI_INTERNALS__ = {};
        (uiState as any).isBackendConnected = false;
    });

    it("loadCompanyLocal maps the SQLite row and returns null when absent", async () => {
        mockInvoke.mockResolvedValueOnce(makeCompanyFull());
        const found = await loadCompanyLocal("1");
        expect(found?.id).toBe("1");
        expect(found?.name).toBe("Test Corp");

        mockInvoke.mockResolvedValueOnce(null);
        expect(await loadCompanyLocal("missing")).toBeNull();
    });

    it("syncCompanyRemote returns null when offline", async () => {
        const prev = window.navigator.onLine;
        Object.defineProperty(window.navigator, "onLine", { value: false, configurable: true });
        try {
            expect(await syncCompanyRemote("1")).toBeNull();
            expect(mockFetchCompanyById).not.toHaveBeenCalled();
        } finally {
            Object.defineProperty(window.navigator, "onLine", { value: prev, configurable: true });
        }
    });

    it("syncCompanyRemote saves and returns the reloaded row when online", async () => {
        mockFetchCompanyById.mockResolvedValueOnce({ id: "1", name: "Remote" });
        mockInvoke.mockResolvedValueOnce(undefined); // save_company_sync
        mockInvoke.mockResolvedValueOnce(makeCompanyFull({ company: { id: "1", name: "Remote" } }));
        const result = await syncCompanyRemote("1");
        expect(result?.name).toBe("Remote");
        expect(mockInvoke).toHaveBeenCalledWith("save_company_sync", expect.anything());
    });

    it("saveCompanyLogo rejects non-images and oversized files", async () => {
        const company = makeCompany();
        const txt = new File(["x"], "a.txt", { type: "text/plain" });
        expect(await saveCompanyLogo(company, txt)).toBeNull();
        const big = new File([new Uint8Array(3 * 1024 * 1024)], "big.png", { type: "image/png" });
        expect(await saveCompanyLogo(company, big)).toBeNull();
        expect(mockInvoke).not.toHaveBeenCalled();
    });

    it("saveCompanyLogo stores data URL locally and registers it in state", async () => {
        const store = createCompanyStore();
        store.addCompany(makeCompany());
        mockInvoke.mockResolvedValue(undefined);
        const file = new File(["logo-bytes"], "logo.png", { type: "image/png" });
        const updated = await saveCompanyLogo(makeCompany(), file);
        expect(updated?.logo).toMatch(/^data:image\/png;base64,/);
        expect(mockInvoke).toHaveBeenCalledWith("save_company_sync", expect.anything());
        expect(get(store.companies)[0].logo).toMatch(/^data:/);
    });

    it("saveCompanyLogo swaps in the hosted URL when connected", async () => {
        (uiState as any).isBackendConnected = true;
        mockUploadCompanyLogo.mockResolvedValueOnce("https://cdn/logo.png");
        mockInvoke.mockResolvedValue(undefined);
        const file = new File(["logo-bytes"], "logo.png", { type: "image/png" });
        const updated = await saveCompanyLogo(makeCompany(), file);
        expect(updated?.logo).toBe("https://cdn/logo.png");
    });
});

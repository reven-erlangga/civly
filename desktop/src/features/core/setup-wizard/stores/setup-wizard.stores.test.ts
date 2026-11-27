import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const { mockUiState } = vi.hoisted(() => ({
    mockUiState: {
        language: "en",
        layout: "center",
        fontSize: "large",
        serverUrl: "http://srv:8000",
        setLanguage: vi.fn(),
        setLayout: vi.fn(),
        setFontSize: vi.fn(),
        saveServerConfig: vi.fn(),
    },
}));

vi.mock("$lib/stores/ui/ui.svelte", () => ({ uiState: mockUiState }));

import { setupWizardStore, isSetupWizardDone } from "./setup-wizard.stores";

describe("setup-wizard.store", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
        setupWizardStore.close();
    });

    it("open() seeds the wizard from current ui state and resets the step", () => {
        setupWizardStore.next();
        setupWizardStore.next();
        setupWizardStore.open();

        expect(get(setupWizardStore.visible)).toBe(true);
        expect(get(setupWizardStore.step)).toBe(0);
        expect(get(setupWizardStore.language)).toBe("en");
        expect(get(setupWizardStore.serverUrl)).toBe("http://srv:8000");
    });

    it("next()/prev() stay within steps 0..2", () => {
        setupWizardStore.open();
        setupWizardStore.prev();
        expect(get(setupWizardStore.step)).toBe(0);
        setupWizardStore.next();
        setupWizardStore.next();
        setupWizardStore.next();
        expect(get(setupWizardStore.step)).toBe(2);
    });

    it("finish() persists preferences, marks done, and closes", async () => {
        setupWizardStore.open();
        setupWizardStore.serverUrl.set(" http://wizard:9000 ");

        await setupWizardStore.finish();

        expect(mockUiState.setLanguage).toHaveBeenCalledWith("en");
        expect(mockUiState.setLayout).toHaveBeenCalledWith("center");
        expect(mockUiState.setFontSize).toHaveBeenCalledWith("large");
        expect(mockUiState.saveServerConfig).toHaveBeenCalledWith("http://wizard:9000");
        expect(localStorage.getItem("pref_wizard_done")).toBe("1");
        expect(get(setupWizardStore.visible)).toBe(false);
        expect(isSetupWizardDone()).toBe(true);
    });

    it("finish() without a server url skips server config", async () => {
        setupWizardStore.open();
        setupWizardStore.serverUrl.set("  ");

        await setupWizardStore.finish();

        expect(mockUiState.saveServerConfig).not.toHaveBeenCalled();
    });

    it("isSetupWizardDone() is safe when localStorage throws", () => {
        const original = Storage.prototype.getItem;
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("blocked");
        });
        expect(isSetupWizardDone()).toBe(true);
        Storage.prototype.getItem = original;
    });
});

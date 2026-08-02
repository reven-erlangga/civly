import { get } from "svelte/store";
import { uiState } from "$lib/stores/ui.svelte";
import { createActivationStore } from "./activation-form.stores";
import { activateLicense } from "../services/activation-repository.service";

class ModalManagementStore {
    #closeTimeoutId: number | null = null;

    /** Expose the internal timeout id for tests/inspection. */
    get closeTimeoutId(): number | null {
        return this.#closeTimeoutId;
    }

    clearTimeout() {
        if (this.#closeTimeoutId !== null) {
            window.clearTimeout(this.#closeTimeoutId);
            this.#closeTimeoutId = null;
        }
    }

    close() {
        this.clearTimeout();
        createActivationStore().reset();
        uiState.closeActivation();
    }

    async activate() {
        const form = createActivationStore();
        const validationError = form.validate();
        if (validationError) {
            form.setError(validationError);
            return;
        }

        form.setValidating();
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8000/graphql";
        const code = get(form.licenseKey);
        const result = await activateLicense(serverUrl, code);

        form.setResult(result);

        if (result.success) {
            uiState.isActivated = true;
            this.clearTimeout();
            this.#closeTimeoutId = window.setTimeout(() => {
                this.close();
            }, 1400);
        }
    }

    destroy() {
        this.clearTimeout();
    }
}

let instance: ModalManagementStore | null = null;

export function createModalManagementStore() {
    if (!instance) {
        instance = new ModalManagementStore();
    }
    return instance;
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
    instance = null;
}

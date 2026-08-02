import { derived, get, writable } from "svelte/store";
import type { FormState } from "@shared/type/form.type";
import { FormStatus } from "@shared/type/response.type";
import type { ActivationResult } from "../types/activation.type";
import {
    KEY_LENGTH,
    createEmptyKeys,
    sanitizeChar,
    sanitizeText,
    validateLicenseKey,
} from "./activation-form-validation.stores";

export type ActivationRequestPayload = { keys: string[] };
export type ActivationFormState = FormState<ActivationResult, ActivationRequestPayload>;

const initialState: ActivationFormState = {
    request: { payload: { keys: createEmptyKeys() } },
    response: { meta: { status: FormStatus.idle, loading: false, message: "" } },
};

const state = writable<ActivationFormState>({ ...initialState });

export const keys = derived(state, ($s) => $s.request.payload?.keys ?? []);
export const isValidating = derived(state, ($s) => $s.response.meta?.loading ?? false);
export const status = derived(state, ($s) => ($s.response.meta?.status as FormStatus) ?? FormStatus.idle);
export const message = derived(state, ($s) => $s.response.meta?.message ?? "");
export const licenseKey = derived(keys, ($k) => $k.join(""));
export const isReady = derived(licenseKey, ($k) => $k.length === KEY_LENGTH);

let instance: ReturnType<typeof createFormStore> | null = null;

function createFormStore() {
    const updateResponse = (meta: Partial<NonNullable<ActivationFormState["response"]["meta"]>>, data?: ActivationResult) =>
        state.update((s) => ({
            ...s,
            response: { ...s.response, data: data ?? s.response.data, meta: { ...s.response.meta, ...meta } },
        }));

    const updateKeys = (fn: (keys: string[]) => string[]) =>
        state.update((s) => ({
            ...s,
            request: { ...s.request, payload: { keys: fn([...(s.request.payload?.keys ?? [])]) } },
            response: { ...s.response, meta: { ...s.response.meta, status: FormStatus.idle, loading: false, message: "" } },
        }));

    return {
        state,
        keys,
        isValidating,
        status,
        message,
        licenseKey,
        isReady,
        setKeyAt: (index: number, value: string) =>
            updateKeys((k) => {
                k[index] = sanitizeChar(value);
                return k;
            }),
        handleBackspace: (index: number) =>
            updateKeys((k) => {
                k[index] = "";
                return k;
            }),
        handlePaste: (text: string) =>
            updateKeys(() => {
                const next = createEmptyKeys();
                const sanitized = sanitizeText(text);
                for (let i = 0; i < sanitized.length; i++) next[i] = sanitized[i];
                return next;
            }),
        validate: () => validateLicenseKey(get(licenseKey)),
        setValidating: () => updateResponse({ status: FormStatus.loading, loading: true, message: "" }),
        setResult: (res: ActivationResult) =>
            updateResponse({ status: res.success ? FormStatus.success : FormStatus.error, loading: false, message: res.message }, res),
        setError: (msg: string) => updateResponse({ status: FormStatus.error, loading: false, message: msg }),
        reset: () => state.set({ ...initialState }),
        clear: () => updateKeys(() => createEmptyKeys()),
    };
}

export function createActivationStore() {
    return (instance ??= createFormStore());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
    instance = null;
}

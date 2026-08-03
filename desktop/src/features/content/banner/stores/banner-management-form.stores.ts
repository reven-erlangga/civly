import { writable, get, derived } from "svelte/store";
import type { Banner, BannerFormState } from "../types/banner.type";
import { bannerFormSchema } from "../schemas/banner.schema";
import { FormStatus } from "@shared/type/response.type";
import type { CreateBannerInput, UpdateBannerInput } from "../types/banner.type";

function serializeMeta(meta?: Record<string, unknown> | null): string {
    if (!meta) return "";
    try {
        return JSON.stringify(meta, null, 2);
    } catch {
        return "";
    }
}

const initialState: BannerFormState = {
    title: "",
    content: "",
    isActive: true,
    meta: "",
    startAt: "",
    endAt: "",
};

export function createBannerFormStore(mainStore: any) {
    const state = writable<BannerFormState>({ ...initialState });

    const data = derived(state, ($s) => $s);
    const status = derived(state, ($s) => $s.status as FormStatus);
    const message = derived(state, ($s) => $s.message || "");
    const isLoading = derived(state, ($s) => $s.status === FormStatus.loading);

    function startCreate() {
        state.set({ ...initialState });
    }

    function startEdit(banner: Banner) {
        state.set({
            id: banner.id,
            title: banner.title,
            content: banner.content,
            isActive: banner.isActive,
            meta: serializeMeta(banner.meta),
            startAt: banner.startAt || "",
            endAt: banner.endAt || "",
        });
    }

    function updateField(field: keyof BannerFormState, value: string | boolean) {
        state.update((curr) => ({
            ...curr,
            [field]: value,
        }));
    }

    async function submitForm(): Promise<boolean> {
        const current = get(state);
        const isEditing = Boolean(current.id);

        const validation = bannerFormSchema.safeParse(current);
        if (!validation.success) {
            const fieldErrors: Record<string, string> = {};
            validation.error.issues.forEach((issue) => {
                const key = issue.path[0] as string;
                if (key) fieldErrors[key] = issue.message;
            });
            state.update((curr) => ({
                ...curr,
                errors: fieldErrors,
                status: FormStatus.error,
                message: "Mohon periksa kembali inputan formulir Anda.",
            }));
            return false;
        }

        state.update((curr) => ({
            ...curr,
            status: FormStatus.loading,
            message: isEditing ? "Memperbarui banner..." : "Menyimpan banner...",
        }));

        const v = validation.data;
        const startAt = v.startAt ? new Date(v.startAt).toISOString() : null;
        const endAt = v.endAt ? new Date(v.endAt).toISOString() : null;
        let meta: Record<string, unknown> | null = null;
        if (v.meta && v.meta.trim()) {
            try {
                meta = JSON.parse(v.meta);
            } catch {
                meta = null;
            }
        }

        try {
            if (isEditing && current.id) {
                const input: UpdateBannerInput = {
                    title: v.title,
                    content: v.content,
                    isActive: v.isActive,
                    meta,
                    startAt,
                    endAt,
                };
                return await mainStore.updateBannerItem(current.id, input);
            } else {
                const input: CreateBannerInput = {
                    title: v.title,
                    content: v.content,
                    isActive: v.isActive,
                    meta,
                    startAt,
                    endAt,
                };
                return await mainStore.addBanner(input);
            }
        } catch (error: any) {
            state.update((curr) => ({
                ...curr,
                status: FormStatus.error,
                message: error.message || "Gagal menyimpan banner.",
            }));
            return false;
        }
    }

    function dismissAlert() {
        state.update((curr) => ({
            ...curr,
            status: FormStatus.idle,
            message: "",
        }));
    }

    return {
        state,
        data,
        status,
        message,
        isLoading,
        startCreate,
        startEdit,
        updateField,
        submitForm,
        dismissAlert,
    };
}

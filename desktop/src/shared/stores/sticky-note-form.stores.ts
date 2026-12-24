import { writable, get, derived } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type { StickyNote, StickyNoteFormState, CreateStickyNoteInput } from "../../features/content/sticky-note/shared/types/sticky-note.type";
import { createStickyNote, updateStickyNote } from "../../features/content/sticky-note/shared/services/sticky-note-repository.service";
import { stickyNoteFormSchema } from "../../features/content/sticky-note/shared/schemas/sticky-note.schema";
import { uiState } from "$lib/stores/ui/ui.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { FormStatus } from "@shared/type/response.type";

const initialState: StickyNoteFormState = {
    editingNote: null,
    data: {
        title: "",
        content: "",
        color: "#ffeef8"
    },
    errors: {},
    meta: {
        loading: false,
        message: "",
        status: FormStatus.idle
    }
};

export function createStickyNoteFormStore(mainStore: any) {
    const state = writable<StickyNoteFormState>({ ...initialState });

    const data = derived(state, ($state) => $state.data);
    const errors = derived(state, ($state) => $state.errors);
    const editingNote = derived(state, ($state) => $state.editingNote);
    const isLoading = derived(state, ($state) => $state.meta.loading);
    const status = derived(state, ($state) => $state.meta.status);
    const message = derived(state, ($state) => $state.meta.message);

    function startCreate() {
        state.set({
            editingNote: null,
            data: {
                title: "",
                content: "",
                color: "#ffeef8"
            },
            errors: {},
            meta: {
                loading: false,
                message: "",
                status: FormStatus.idle
            }
        });
    }

    function startEdit(note: StickyNote) {
        state.set({
            editingNote: note,
            data: {
                title: note.title,
                content: note.content,
                color: note.color || "#ffeef8"
            },
            errors: {},
            meta: {
                loading: false,
                message: "",
                status: FormStatus.idle
            }
        });
    }

    function updateField<K extends keyof CreateStickyNoteInput>(field: K, value: CreateStickyNoteInput[K]) {
        state.update((curr) => ({
            ...curr,
            data: { ...curr.data, [field]: value },
            errors: { ...curr.errors, [field]: undefined }
        }));
    }

    async function submitForm(): Promise<boolean> {
        const current = get(state);
        
        // Validate with Zod
        const result = stickyNoteFormSchema.safeParse(current.data);
        if (!result.success) {
            const fieldErrors: Partial<Record<keyof CreateStickyNoteInput, string>> = {};
            result.error.issues.forEach((issue) => {
                if (issue.path[0]) {
                    fieldErrors[issue.path[0] as keyof CreateStickyNoteInput] = issue.message;
                }
            });
            state.update((curr) => ({
                ...curr,
                errors: fieldErrors,
                meta: {
                    ...curr.meta,
                    status: FormStatus.error,
                    message: t('companyForm.checkInput')
                }
            }));
            return false;
        }

        state.update((curr) => ({
            ...curr,
            meta: {
                ...curr.meta,
                loading: true,
                status: FormStatus.loading
            }
        }));

        try {
            const serverUrl = resolveServerUrl();
            
            if (current.editingNote) {
                const updated = await updateStickyNote(serverUrl, {
                    id: current.editingNote.id,
                    title: result.data.title,
                    content: result.data.content,
                    color: result.data.color
                });
                mainStore.updateNote(updated);
            } else {
                const created = await createStickyNote(serverUrl, {
                    title: result.data.title,
                    content: result.data.content,
                    color: result.data.color
                });
                mainStore.addNote(created);
            }

            state.update((curr) => ({
                ...curr,
                meta: {
                    loading: false,
                    status: FormStatus.success,
                    message: t('stickyForm.saved')
                }
            }));
            return true;
        } catch (error: any) {
            state.update((curr) => ({
                ...curr,
                meta: {
                    loading: false,
                    status: FormStatus.error,
                    message: error.message || t('stickyForm.saveFailed')
                }
            }));
            return false;
        }
    }

    return {
        state,
        data,
        errors,
        editingNote,
        isLoading,
        status,
        message,
        startCreate,
        startEdit,
        updateField,
        submitForm
    };
}

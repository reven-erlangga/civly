import { derived, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type { StickyNote, StickyNoteState } from "../../shared/types/sticky-note.type";
import {
    fetchStickyNotes,
    createStickyNote,
    updateStickyNote
} from "../../shared/services/sticky-note-repository.service";
import { uiState } from "$lib/stores/ui/ui.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { FormStatus } from "@shared/type/response.type";

const initialState: StickyNoteState = {
    notes: [],
    selectedNote: null,
    searchQuery: "",
    showModal: false,
    meta: {
        loading: false,
        message: "",
        status: FormStatus.idle
    }
};

let instance: ReturnType<typeof createStickyNoteStoreInternal> | null = null;

function createStickyNoteStoreInternal() {
    const state = writable<StickyNoteState>({ ...initialState });

    const notes = derived(state, ($s) => $s.notes);
    const selectedNote = derived(state, ($s) => $s.selectedNote);
    const searchQuery = derived(state, ($s) => $s.searchQuery);
    const showModal = derived(state, ($s) => $s.showModal);
    const isLoading = derived(state, ($s) => $s.meta.loading);
    const status = derived(state, ($s) => $s.meta.status);
    const message = derived(state, ($s) => $s.meta.message);

    const filteredNotes = derived([notes, searchQuery], ([$notes, $searchQuery]) => {
        const query = $searchQuery.trim().toLowerCase();
        if (!query) return $notes;
        return $notes.filter(
            (n) => n.title.toLowerCase().includes(query) || n.content.toLowerCase().includes(query)
        );
    });

    function setSearchQuery(query: string) {
        state.update((curr) => ({ ...curr, searchQuery: query }));
    }

    function openModal(note?: StickyNote) {
        state.update((curr) => ({ ...curr, selectedNote: note || null, showModal: true }));
    }

    function closeModal() {
        state.update((curr) => ({ ...curr, selectedNote: null, showModal: false }));
    }

    async function loadNotes() {
        state.update((curr) => ({
            ...curr,
            meta: { ...curr.meta, loading: true, status: FormStatus.loading }
        }));
        try {
            const serverUrl = resolveServerUrl();
            // A slow backend must not leave the canvas loading forever.
            const data = await Promise.race([
                fetchStickyNotes(serverUrl),
                new Promise<StickyNote[]>((_, reject) =>
                    setTimeout(() => reject(new Error("Timed out loading notes")), 8000)
                ),
            ]);
            state.update((curr) => {
                // Keep notes created while this load was in flight (optimistic
                // create would otherwise be wiped by the incoming snapshot).
                const loadedIds = new Set(data.map((n) => n.id));
                const pending = curr.notes.filter((n) => !loadedIds.has(n.id));
                return {
                    ...curr,
                    notes: [...data, ...pending],
                    meta: { loading: false, status: FormStatus.success, message: "" }
                };
            });
        } catch (error: any) {
            state.update((curr) => ({
                ...curr,
                meta: {
                    loading: false,
                    status: FormStatus.error,
                    message: error.message || t('sticky.loadFailed')
                }
            }));
        }
    }

    /** Optimistic create — append locally to end of list, then sync to GraphQL */
    async function createNoteAndSync(color: string, customId?: string): Promise<StickyNote> {
        const tempId = customId || `temp-${crypto.randomUUID()}`;
        const tempNote: StickyNote = {
            id: tempId,
            pcFingerprint: "",
            title: "Catatan Baru",
            content: "",
            color,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        state.update((curr) => ({ ...curr, notes: [...curr.notes, tempNote] }));

        try {
            const serverUrl = resolveServerUrl();
            const created = await createStickyNote(serverUrl, {
                id: tempId,
                title: tempNote.title,
                content: tempNote.content,
                color
            });
            // IDs already match — just update store note with server/local response
            state.update((curr) => ({
                ...curr,
                notes: curr.notes.map((n) => (n.id === tempId ? { ...n, ...created, id: tempId } : n))
            }));
            return created;
        } catch {
            return tempNote;
        }
    }

    function addNote(note: StickyNote) {
        state.update((curr) => ({ ...curr, notes: [...curr.notes, note] }));
    }

    function updateNote(note: StickyNote) {
        state.update((curr) => ({
            ...curr,
            notes: curr.notes.map((n) => (n.id === note.id ? note : n))
        }));
    }

    /** Update color locally then sync to GraphQL */
    async function updateNoteColor(id: string, color: string) {
        state.update((curr) => ({
            ...curr,
            notes: curr.notes.map((n) => (n.id === id ? { ...n, color } : n))
        }));
        if (id.startsWith("temp-")) return;
        try {
            const serverUrl = resolveServerUrl();
            await updateStickyNote(serverUrl, { id, color });
        } catch {
            // silently ignore — color change is local-first
        }
    }

    return {
        state,
        notes,
        selectedNote,
        searchQuery,
        showModal,
        isLoading,
        status,
        message,
        filteredNotes,
        setSearchQuery,
        openModal,
        closeModal,
        loadNotes,
        addNote,
        createNoteAndSync,
        updateNote,
        updateNoteColor
    };
}

export function createStickyNoteStore() {
    return (instance ??= createStickyNoteStoreInternal());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
    instance = null;
}

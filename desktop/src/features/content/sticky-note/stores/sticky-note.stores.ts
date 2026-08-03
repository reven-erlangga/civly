import { derived, writable } from "svelte/store";
import type { StickyNote, StickyNoteState } from "../types/sticky-note.type";
import {
    fetchStickyNotes,
    createStickyNote,
    updateStickyNote,
    deleteStickyNote,
    deleteAllStickyNotes
} from "../services/sticky-note-repository.service";
import { uiState } from "$lib/stores/ui.svelte";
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
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            const data = await fetchStickyNotes(serverUrl);
            state.update((curr) => ({
                ...curr,
                notes: data,
                meta: { loading: false, status: FormStatus.success, message: "" }
            }));
        } catch (error: any) {
            state.update((curr) => ({
                ...curr,
                meta: {
                    loading: false,
                    status: FormStatus.error,
                    message: error.message || "Gagal memuat catatan tempel."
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
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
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
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await updateStickyNote(serverUrl, { id, color });
        } catch {
            // silently ignore — color change is local-first
        }
    }

    async function removeNote(id: string) {
        // Optimistic remove locally first
        state.update((curr) => ({
            ...curr,
            notes: curr.notes.filter((n) => n.id !== id)
        }));
        try {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await deleteStickyNote(serverUrl, id);
        } catch {
            // silent ignore on offline/fail
        }
    }

    async function removeAllNotes() {
        // Optimistic clear all locally first
        state.update((curr) => ({
            ...curr,
            notes: []
        }));
        try {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await deleteAllStickyNotes(serverUrl);
        } catch {
            // silent ignore on offline/fail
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
        updateNoteColor,
        removeNote,
        removeAllNotes
    };
}

export function createStickyNoteStore() {
    return (instance ??= createStickyNoteStoreInternal());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
    instance = null;
}

import { get, writable } from "svelte/store";
import { createStickyNoteStore } from "../../read/stores/sticky-note.stores";
import {
    updateStickyNoteLocalSide,
    updateStickyNoteRemote,
} from "../services/update-sticky-note.service";
import type { StickyNote } from "../../shared/types/sticky-note.type";

export { STICKY_NOTE_COLORS } from "../../shared/stores/sticky-note-colors.stores";

/** Per-note color picker visibility. */
export const showColorPicker = writable<Record<string, boolean>>({});

/** Debounced auto-save timers per note. */
const saveTimers: Record<string, ReturnType<typeof setTimeout>> = {};

export function toggleColorPicker(id: string) {
    showColorPicker.update((curr) => ({ ...curr, [id]: !curr[id] }));
}

export function pickColor(id: string, color: string) {
    createStickyNoteStore().updateNoteColor(id, color);
    showColorPicker.update((curr) => ({ ...curr, [id]: false }));
}

export function debouncedSave(id: string, title: string, content: string) {
    if (saveTimers[id]) clearTimeout(saveTimers[id]);
    saveTimers[id] = setTimeout(() => {
        updateStickyNoteLocalSide(id, { title, content }).catch(() => {});
        delete saveTimers[id];
    }, 500);
}

export function handleTitleInput(noteId: string, value: string) {
    const store = createStickyNoteStore();
    const note = get(store.filteredNotes).find((n) => n.id === noteId);
    if (note) {
        note.title = value;
        store.updateNote(note);
        debouncedSave(noteId, note.title, note.content);
    }
}

export function handleContentInput(noteId: string, value: string) {
    const store = createStickyNoteStore();
    const note = get(store.filteredNotes).find((n) => n.id === noteId);
    if (note) {
        note.content = value;
        store.updateNote(note);
        debouncedSave(noteId, note.title, note.content);
    }
}

export async function handleBlur(note: StickyNote) {
    if (note.id.startsWith("temp-")) return;
    try {
        await updateStickyNoteRemote({
            id: note.id,
            title: note.title,
            content: note.content,
        });
    } catch {
        // ignore — local-first
    }
}

/** Clear all pending auto-save timers (call on unmount). */
export function clearSaveTimers() {
    for (const timer of Object.values(saveTimers)) clearTimeout(timer);
}

/** @internal Test helper to reset the singleton state between tests. */
export function _resetEditStickyNoteStore(): void {
    showColorPicker.set({});
    clearSaveTimers();
}

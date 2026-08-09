import { resolveServerUrl } from "@shared/utils/server-url.util";
import {
    deleteStickyNote,
    deleteAllStickyNotes,
} from "../../shared/services/sticky-note-repository.service";


/** Delete a single note on the remote backend (best-effort). */
export async function deleteStickyNoteRemote(id: string): Promise<void> {
    await deleteStickyNote(resolveServerUrl(), id);
}

/** Delete all notes on the remote backend (best-effort). */
export async function deleteAllStickyNotesRemote(): Promise<void> {
    await deleteAllStickyNotes(resolveServerUrl());
}

import {
    updateStickyNote,
    updateStickyNoteLocal,
} from "../../shared/services/sticky-note-repository.service";
import type { UpdateStickyNoteInput } from "../../shared/types/sticky-note.type";
import { resolveServerUrl } from "@shared/utils/server-url.util";


/** Persist note changes into the local SQLite DB (offline-first). */
export async function updateStickyNoteLocalSide(
    id: string,
    input: Partial<UpdateStickyNoteInput>,
): Promise<void> {
    await updateStickyNoteLocal(id, input);
}

/** Sync note changes to the remote backend (best-effort). */
export async function updateStickyNoteRemote(
    input: UpdateStickyNoteInput,
): Promise<void> {
    await updateStickyNote(resolveServerUrl(), input);
}

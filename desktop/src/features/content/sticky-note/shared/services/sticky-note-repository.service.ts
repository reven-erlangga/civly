import { invoke } from "@tauri-apps/api/core";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders, getDeviceFingerprint, syncMutation, registerSyncMutation, enqueueAndSync } from "@shared/utils/sync.util";
import { LIST_ALL_STICKY_NOTES_QUERY } from "../../read/graphql/list-all-sticky-notes.graphql";
import { CREATE_STICKY_NOTE_MUTATION } from "../../create/graphql/create-sticky-note.graphql";
import { UPDATE_STICKY_NOTE_MUTATION } from "../../edit/graphql/update-sticky-note.graphql";
import { DELETE_STICKY_NOTE_MUTATION } from "../../remove/graphql/delete-sticky-note.graphql";
import { DELETE_ALL_STICKY_NOTES_MUTATION } from "../../remove/graphql/delete-all-sticky-notes.graphql";
import type {
    StickyNote,
    CreateStickyNoteInput,
    UpdateStickyNoteInput,
    ListAllStickyNotesQueryData,
    CreateStickyNoteMutationData,
    CreateStickyNoteMutationVariables,
    UpdateStickyNoteMutationData,
    UpdateStickyNoteMutationVariables,
    DeleteStickyNoteMutationData,
    DeleteStickyNoteMutationVariables,
    DeleteAllStickyNotesMutationData
} from "../types/sticky-note.type";

// Register mutations for offline queue processing
registerSyncMutation("sticky_note", "create", CREATE_STICKY_NOTE_MUTATION);
registerSyncMutation("sticky_note", "update", UPDATE_STICKY_NOTE_MUTATION);
registerSyncMutation("sticky_note", "delete", DELETE_STICKY_NOTE_MUTATION);
registerSyncMutation("sticky_note", "deleteAll", DELETE_ALL_STICKY_NOTES_MUTATION);

function mapLocalNote(note: any): StickyNote {
    return {
        id: note.id,
        pcFingerprint: note.pc_fingerprint || "",
        title: note.title || "",
        content: note.content || "",
        color: note.color || null,
        createdAt: note.created_at || new Date().toISOString(),
        updatedAt: note.updated_at || new Date().toISOString(),
        isStore: note.is_store === true || note.is_store === 1,
    } as StickyNote;
}

// ======================== LOCAL SQLITE (Tauri) ========================

export async function fetchLocalStickyNotes(): Promise<StickyNote[]> {
    try {
        const fingerprint = await getDeviceFingerprint();
        const notes = await invoke<any[]>("list_sticky_notes", { fingerprint });
        return (notes || []).map(mapLocalNote);
    } catch (e) {
        console.warn("Failed to load sticky notes from local DB:", e);
        return [];
    }
}

export async function saveStickyNoteLocal(input: CreateStickyNoteInput): Promise<StickyNote> {
    const fingerprint = await getDeviceFingerprint();
    // Generate a temp ID if not provided — this becomes the real ID
    const tempId = `temp-${crypto.randomUUID()}`;
    const payload = { id: tempId, ...input };
    try {
        const created = await invoke<any>("create_sticky_note", { payload, fingerprint });
        return mapLocalNote(created);
    } catch (e) {
        console.warn("create_sticky_note local failed:", e);
        // Return something so the UI can still work optimistically
        return {
            id: tempId,
            pcFingerprint: fingerprint,
            title: input.title,
            content: input.content || "",
            color: input.color || null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        } as StickyNote;
    }
}

export async function updateStickyNoteLocal(id: string, input: Partial<UpdateStickyNoteInput>): Promise<void> {
    try {
        await invoke("update_sticky_note", { id, payload: input });
    } catch (e) {
        console.warn("update_sticky_note local failed:", e);
    }
}

export async function deleteStickyNoteLocal(id: string): Promise<void> {
    try {
        await invoke("delete_sticky_note", { id });
    } catch (e) {
        console.warn("delete_sticky_note local failed:", e);
    }
}

export async function deleteAllStickyNotesLocal(): Promise<void> {
    try {
        const fingerprint = await getDeviceFingerprint();
        await invoke("delete_all_sticky_notes", { fingerprint });
    } catch (e) {
        console.warn("delete_all_sticky_notes local failed:", e);
    }
}

export async function markStickyNoteStored(id: string): Promise<void> {
    try {
        await invoke("mark_sticky_note_stored", { id });
    } catch (e) {
        console.warn("mark_sticky_note_stored failed:", e);
    }
}

export async function saveStickyNoteSync(note: StickyNote): Promise<void> {
    try {
        await invoke("save_sticky_note_sync", { note });
    } catch (e) {
        console.warn("save_sticky_note_sync failed:", e);
    }
}

// ======================== BACKEND SYNC (GraphQL) ========================

/** Load from local DB first, then try backend in background */
export async function fetchStickyNotes(serverUrl: string): Promise<StickyNote[]> {
    // 1. Load from local DB immediately
    const localNotes = await fetchLocalStickyNotes();

    // 2. Try backend in background — merge results if successful
    if (!serverUrl) return localNotes;
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<ListAllStickyNotesQueryData>({
            query: LIST_ALL_STICKY_NOTES_QUERY,
            fetchPolicy: "network-only",
            context: { headers }
        });

        const backendNotes: StickyNote[] = result.data?.listAllStickyNotes ?? [];

        // Cache backend notes locally so they survive offline reloads.
        for (const note of backendNotes) {
            await saveStickyNoteSync(note);
        }

        // Garbage-collect stale temp rows synced via the offline queue: the queue
        // path marks is_store=1 but never caches the backend copy or deletes the
        // temp row. A temp-* row that was stored has its copy on the backend now,
        // so delete it (best-effort) rather than leave dead rows in the DB.
        const backendIds = new Set(backendNotes.map(n => n.id));
        for (const local of localNotes) {
            if (local.id.startsWith("temp-") && local.isStore && !backendIds.has(local.id)) {
                deleteStickyNoteLocal(local.id).catch(() => {});
            }
        }

        // Merge with dedup: keep only local notes that aren't yet on the backend
        // and haven't been stored. A synced temp-id row (is_store=1) is dropped in
        // favour of its backend copy, avoiding duplicates.
        const pendingLocal = localNotes.filter(n => !backendIds.has(n.id) && !n.isStore);
        return [...backendNotes, ...pendingLocal];
    } catch {
        // Backend unavailable — return local data only
        return localNotes;
    }
}


/** Save to local SQLite FIRST, then queue sync to backend */
export async function createStickyNote(serverUrl: string, input: CreateStickyNoteInput): Promise<StickyNote> {
    // 1. Save to local SQLite first (generate temp ID)
    const localNote = await saveStickyNoteLocal(input);

    // 2. Queue sync to backend (fire-and-forget) — DON'T send temp ID, backend generates its own UUID
    if (serverUrl) {
        syncMutation<{ createStickyNote: StickyNote }>(
            CREATE_STICKY_NOTE_MUTATION,
            { input: { title: localNote.title, content: localNote.content, color: localNote.color } },
            "sticky_note",
            "create",
            serverUrl
        ).then(result => {
            if (result.success && result.data?.createStickyNote) {
                const backendNote = result.data.createStickyNote;
                // Reconcile: store the backend real-id copy and drop the temp-id
                // row so the DB doesn't accumulate a duplicate for every offline
                // note once it syncs.
                saveStickyNoteSync(backendNote).then(() => {
                    deleteStickyNoteLocal(localNote.id);
                }).catch(() => {});
            }
        }).catch(() => {});
    }

    return localNote;
}

export async function updateStickyNote(serverUrl: string, input: UpdateStickyNoteInput): Promise<StickyNote> {
    // 1. Update local SQLite first
    await updateStickyNoteLocal(input.id, input);

    // 2. Queue sync to backend (fire-and-forget) — skip if still temp ID (not yet synced)
    if (serverUrl && !input.id.startsWith("temp-")) {
        syncMutation<{ updateStickyNote: StickyNote }>(
            UPDATE_STICKY_NOTE_MUTATION,
            { input },
            "sticky_note",
            "update",
            serverUrl
        ).then(result => {
            if (result.success && result.data?.updateStickyNote) {
                markStickyNoteStored(input.id);
            }
        }).catch(() => {});
    }

    return input as unknown as StickyNote;
}

export async function deleteStickyNote(serverUrl: string, id: string): Promise<boolean> {
    // 1. Delete from local SQLite first
    await deleteStickyNoteLocal(id);

    // 2. Queue sync to backend (fire-and-forget) — skip if still temp ID (not yet synced)
    if (serverUrl && !id.startsWith("temp-")) {
        enqueueAndSync("sticky_note", "delete", { id }, serverUrl).catch(() => {});
    }
    return true;
}

export async function deleteAllStickyNotes(serverUrl: string): Promise<boolean> {
    // 1. Delete all from local SQLite first
    await deleteAllStickyNotesLocal();

    // 2. Queue sync to backend (fire-and-forget)
    if (serverUrl) {
        enqueueAndSync("sticky_note", "deleteAll", {}, serverUrl).catch(() => {});
    }
    return true;
}


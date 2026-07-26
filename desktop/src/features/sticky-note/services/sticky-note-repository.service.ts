import { getApolloClient } from "../../../shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders } from "../../../shared/utils/sync.util";
import { LIST_ALL_STICKY_NOTES_QUERY } from "../graphql/list-all-sticky-notes.graphql";
import { CREATE_STICKY_NOTE_MUTATION } from "../graphql/create-sticky-note.graphql";
import { UPDATE_STICKY_NOTE_MUTATION } from "../graphql/update-sticky-note.graphql";
import { DELETE_STICKY_NOTE_MUTATION } from "../graphql/delete-sticky-note.graphql";
import { DELETE_ALL_STICKY_NOTES_MUTATION } from "../graphql/delete-all-sticky-notes.graphql";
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


export async function fetchStickyNotes(serverUrl: string): Promise<StickyNote[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<ListAllStickyNotesQueryData>({
            query: LIST_ALL_STICKY_NOTES_QUERY,
            fetchPolicy: "network-only",
            context: { headers }
        });

        return result.data?.listAllStickyNotes ?? [];
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}


export async function createStickyNote(serverUrl: string, input: CreateStickyNoteInput): Promise<StickyNote> {
    if (!serverUrl) throw new Error("URL Server wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<CreateStickyNoteMutationData, CreateStickyNoteMutationVariables>({
            mutation: CREATE_STICKY_NOTE_MUTATION,
            variables: { input },
            context: { headers }
        });

        const data = result.data?.createStickyNote;
        if (!data) {
            throw new Error("Gagal membuat catatan tempel.");
        }

        return data;
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function updateStickyNote(serverUrl: string, input: UpdateStickyNoteInput): Promise<StickyNote> {
    if (!serverUrl || !input.id) throw new Error("URL Server dan ID Catatan wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<UpdateStickyNoteMutationData, UpdateStickyNoteMutationVariables>({
            mutation: UPDATE_STICKY_NOTE_MUTATION,
            variables: { input },
            context: { headers }
        });

        const data = result.data?.updateStickyNote;
        if (!data) {
            throw new Error("Gagal memperbarui catatan tempel.");
        }

        return data;
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function deleteStickyNote(serverUrl: string, id: string): Promise<boolean> {
    if (!serverUrl || !id) throw new Error("URL Server dan ID Catatan wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<DeleteStickyNoteMutationData, DeleteStickyNoteMutationVariables>({
            mutation: DELETE_STICKY_NOTE_MUTATION,
            variables: { id },
            context: { headers }
        });

        return result.data?.deleteStickyNote ?? true;
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function deleteAllStickyNotes(serverUrl: string): Promise<boolean> {
    if (!serverUrl) throw new Error("URL Server wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<DeleteAllStickyNotesMutationData>({
            mutation: DELETE_ALL_STICKY_NOTES_MUTATION,
            context: { headers }
        });

        return result.data?.deleteAllStickyNotes ?? true;
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}


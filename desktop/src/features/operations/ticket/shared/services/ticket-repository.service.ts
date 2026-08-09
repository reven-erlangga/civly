import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders, syncMutation, registerSyncMutation, enqueueAndSync } from "@shared/utils/sync.util";
import { LIST_TICKETS_QUERY } from "../../read/graphql/list-tickets.graphql";
import { VIEW_TICKET_QUERY } from "../../read/graphql/view-ticket.graphql";
import { CREATE_TICKET_MUTATION } from "../../create/graphql/create-ticket.graphql";
import { UPDATE_TICKET_MUTATION } from "../../edit/graphql/update-ticket.graphql";
import { DELETE_TICKET_MUTATION } from "../../remove/graphql/delete-ticket.graphql";

// Register mutations for offline queue processing
registerSyncMutation("ticket", "create", CREATE_TICKET_MUTATION);
registerSyncMutation("ticket", "update", UPDATE_TICKET_MUTATION);
registerSyncMutation("ticket", "delete", DELETE_TICKET_MUTATION);
import { UPLOAD_FILE_MUTATION } from "../graphql/upload-file.graphql";
import { SYNC_ATTACHMENTS_MUTATION } from "../../edit/graphql/sync-attachments.graphql";
import type {
    Ticket,
    CreateTicketInput,
    UpdateTicketInput,
    UploadFileInput,
    SearchTicketsQueryData,
    SearchTicketsQueryVariables,
    ViewTicketQueryData,
    ViewTicketQueryVariables,
    OpenTicketMutationData,
    OpenTicketMutationVariables,
    ResolveTicketMutationData,
    ResolveTicketMutationVariables,
    RemoveTicketMutationData,
    RemoveTicketMutationVariables,
    UploadFileMutationData,
    UploadFileMutationVariables,
    SyncAttachmentsMutationData,
    SyncAttachmentsMutationVariables
} from "../types/ticket.type";

export async function fetchTickets(
    serverUrl: string,
    status?: string | null,
    priority?: string | null
): Promise<Ticket[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    const variables: SearchTicketsQueryVariables = {};
    if (status && status !== "All") {
        variables.status = status;
    }
    if (priority && priority !== "All") {
        variables.priority = priority;
    }

    try {
        const result = await client.query<SearchTicketsQueryData, SearchTicketsQueryVariables>({
            query: LIST_TICKETS_QUERY,
            variables,
            fetchPolicy: "network-only",
            context: { headers }
        });

        return result.data?.listTickets?.data ?? [];
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function fetchTicketDetail(serverUrl: string, id: string): Promise<Ticket> {
    if (!serverUrl || !id) throw new Error("URL Server dan ID Tiket wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<ViewTicketQueryData, ViewTicketQueryVariables>({
            query: VIEW_TICKET_QUERY,
            variables: { id },
            fetchPolicy: "network-only",
            context: { headers }
        });

        if (!result.data?.ticket) {
            throw new Error("Ticket tidak ditemukan.");
        }

        return result.data.ticket;
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function createTicket(serverUrl: string, input: CreateTicketInput): Promise<Ticket> {
    if (!serverUrl) throw new Error("URL Server wajib diisi.");

    // Offline-first: queue to local SQLite first, then attempt sync
    const syncResult = await syncMutation<{ createTicket: any }>(
        CREATE_TICKET_MUTATION,
        { input },
        "ticket",
        "create",
        serverUrl
    );

    if (syncResult.data?.createTicket) {
        const data = syncResult.data.createTicket;
        return {
            id: data.id,
            title: data.title,
            status: data.status,
            priority: data.priority,
            attachmentAssetIds: data.attachmentAssetIds,
            createdBy: data.createdBy
        };
    }

    // Fallback: direct Apollo call
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<OpenTicketMutationData, OpenTicketMutationVariables>({
            mutation: CREATE_TICKET_MUTATION,
            variables: { input },
            context: { headers }
        });

        const data = result.data?.createTicket;
        if (!data) {
            throw new Error("Gagal membuat ticket, data response kosong.");
        }

        return {
            id: data.id,
            title: data.title,
            status: data.status,
            priority: data.priority,
            attachmentAssetIds: data.attachmentAssetIds,
            createdBy: data.createdBy
        };
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function updateTicket(serverUrl: string, id: string, input: UpdateTicketInput): Promise<Ticket> {
    if (!serverUrl || !id) throw new Error("URL Server dan ID Tiket wajib diisi.");

    // Offline-first: queue to local SQLite first, then attempt sync
    const syncResult = await syncMutation<{ updateTicket: any }>(
        UPDATE_TICKET_MUTATION,
        { id, input },
        "ticket",
        "update",
        serverUrl
    );

    if (syncResult.data?.updateTicket) {
        return syncResult.data.updateTicket;
    }

    // Fallback: direct Apollo call
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<ResolveTicketMutationData, ResolveTicketMutationVariables>({
            mutation: UPDATE_TICKET_MUTATION,
            variables: { id, input },
            context: { headers }
        });

        const data = result.data?.updateTicket;
        if (!data) {
            throw new Error("Gagal memperbarui ticket.");
        }

        return data as any;
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function deleteTicket(serverUrl: string, id: string): Promise<boolean> {
    if (!serverUrl || !id) throw new Error("URL Server dan ID Tiket wajib diisi.");

    // Offline-first: queue to local SQLite
    await enqueueAndSync("ticket", "delete", { id }, serverUrl);

    // Best-effort sync
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<RemoveTicketMutationData, RemoveTicketMutationVariables>({
            mutation: DELETE_TICKET_MUTATION,
            variables: { id },
            context: { headers }
        });

        return result.data?.deleteTicket ?? true;
    } catch (error) {
        // Already queued, will retry when online
        return true;
    }
}

export async function uploadFile(serverUrl: string, input: UploadFileInput) {
    if (!serverUrl) throw new Error("URL Server wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<UploadFileMutationData, UploadFileMutationVariables>({
            mutation: UPLOAD_FILE_MUTATION,
            variables: { input },
            context: { headers }
        });

        if (!result.data?.uploadFile) {
            throw new Error("Gagal mengunggah berkas.");
        }

        return result.data.uploadFile;
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function syncTicketAttachments(serverUrl: string, ticketId: string, assetIds: string[]) {
    if (!serverUrl || !ticketId) throw new Error("URL Server dan ID Tiket wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<SyncAttachmentsMutationData, SyncAttachmentsMutationVariables>({
            mutation: SYNC_ATTACHMENTS_MUTATION,
            variables: { ticketId, assetIds },
            context: { headers }
        });

        if (!result.data?.syncTicketAttachments) {
            throw new Error("Gagal menyinkronkan lampiran ticket.");
        }

        return result.data.syncTicketAttachments;
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

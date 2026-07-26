export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface TicketAttachment {
    id: string;
    name: string;
    filePath: string;
    fileSize?: number;
    mimeType: string;
    createdAt?: string;
}

export interface Ticket {
    id: string;
    title: string;
    description?: string;
    status: TicketStatus;
    priority: TicketPriority;
    companyId?: string;
    attachmentAssetIds?: string[];
    attachments?: TicketAttachment[];
    createdBy?: string;
    createdAt?: string;
    updatedAt?: string;
    synced?: boolean;
}

export interface CreateTicketInput {
    title: string;
    description?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
    companyId?: string;
    attachmentAssetIds?: string[];
    createdBy?: string;
}

export interface UpdateTicketInput {
    title?: string;
    description?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
    attachmentAssetIds?: string[];
}

export interface UploadFileInput {
    fileBase64: string;
    fileName: string;
    mimeType: string;
}

export interface SearchTicketsQueryData {
    listTickets: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        data: Ticket[];
    };
}

export interface SearchTicketsQueryVariables {
    status?: string | null;
    priority?: string | null;
}

export interface ViewTicketQueryData {
    ticket: Ticket;
}

export interface ViewTicketQueryVariables {
    id: string;
}

export interface OpenTicketMutationData {
    createTicket: {
        id: string;
        title: string;
        status: TicketStatus;
        priority: TicketPriority;
        attachmentAssetIds?: string[];
        createdBy?: string;
    };
}

export interface OpenTicketMutationVariables {
    input: CreateTicketInput;
}

export interface ResolveTicketMutationData {
    updateTicket: {
        id: string;
        title: string;
        status: TicketStatus;
        priority: TicketPriority;
    };
}

export interface ResolveTicketMutationVariables {
    id: string;
    input: UpdateTicketInput;
}

export interface RemoveTicketMutationData {
    deleteTicket: boolean;
}

export interface RemoveTicketMutationVariables {
    id: string;
}

export interface UploadFileMutationData {
    uploadFile: {
        id: string;
        name: string;
        filePath: string;
        fileSize: number;
        mimeType: string;
    };
}

export interface UploadFileMutationVariables {
    input: UploadFileInput;
}

export interface SyncAttachmentsMutationData {
    syncTicketAttachments: {
        id: string;
        title: string;
        attachmentAssetIds: string[];
        attachments: TicketAttachment[];
    };
}

export interface SyncAttachmentsMutationVariables {
    ticketId: string;
    assetIds: string[];
}

import type { BaseResponse, FormStatus } from "../../../shared/type/response.type";

export interface TicketFormData {
    title: string;
    description: string;
    status: TicketStatus;
    priority?: TicketPriority;
}

export interface TicketState extends BaseResponse<Ticket[]> {
    view: "list" | "detail";
    selectedTicket: Ticket | null;
    searchQuery: string;
    selectedStatus: string;
    selectedPriority: string;
    showModal: boolean;
    showDetailModal: boolean;
    data: Ticket[];
    meta: {
        loading: boolean;
        message: string;
        status: FormStatus;
    };
}

export interface TicketFormState extends BaseResponse<TicketFormData> {
    editingTicket: Ticket | null;
    data: TicketFormData;
    meta: {
        loading: boolean;
        message: string;
        status: FormStatus;
    };
}

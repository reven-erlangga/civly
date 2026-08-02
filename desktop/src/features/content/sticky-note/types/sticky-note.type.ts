import type { FormStatus } from "@shared/type/response.type";

export interface StickyNote {
    id: string;
    pcFingerprint: string;
    title: string;
    content: string;
    color?: string;
    createdAt: string;
    updatedAt: string;
    /** Whether this note has been synced to the backend */
    isStore?: boolean;
}

export interface CreateStickyNoteInput {
    /** Optional client-provided ID for idempotency */
    id?: string;
    title: string;
    content: string;
    color?: string;
}

export interface UpdateStickyNoteInput {
    id: string;
    title?: string;
    content?: string;
    color?: string;
}

export interface ListStickyNotesQueryData {
    listStickyNotes: StickyNote[];
}

export interface ListAllStickyNotesQueryData {
    listAllStickyNotes: StickyNote[];
}

export interface ListStickyNotesQueryVariables {
    limit?: number;
}

export interface CreateStickyNoteMutationData {
    createStickyNote: StickyNote;
}

export interface CreateStickyNoteMutationVariables {
    input: CreateStickyNoteInput;
}

export interface UpdateStickyNoteMutationData {
    updateStickyNote: StickyNote;
}

export interface UpdateStickyNoteMutationVariables {
    input: UpdateStickyNoteInput;
}

export interface DeleteStickyNoteMutationData {
    deleteStickyNote: boolean;
}

export interface DeleteStickyNoteMutationVariables {
    id: string;
}

export interface DeleteAllStickyNotesMutationData {
    deleteAllStickyNotes: boolean;
}

export interface StickyNoteState {
    notes: StickyNote[];
    selectedNote: StickyNote | null;
    searchQuery: string;
    showModal: boolean;
    meta: {
        loading: boolean;
        message: string;
        status: FormStatus;
    };
}

export interface StickyNoteFormState {
    editingNote: StickyNote | null;
    data: CreateStickyNoteInput;
    errors: Partial<Record<keyof CreateStickyNoteInput, string>>;
    meta: {
        loading: boolean;
        message: string;
        status: FormStatus;
    };
}

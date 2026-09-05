export interface FileItem {
    id?: string;
    name: string;
    size?: string;
    type: string;
    uploadedAt?: string;
    isPinned?: boolean;
    /** Remote document URL (backend-synced documents). */
    url?: string;
}

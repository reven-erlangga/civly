export interface TrashItem {
    id: string;
    type: "company" | "project" | "ticket" | "procurement" | "document";
    name: string;
    deletedAt: string;
    deletedBy?: string;
    originalId: string;
}

export interface TrashState {
    items: TrashItem[];
    isLoading: boolean;
    error: string | null;
}

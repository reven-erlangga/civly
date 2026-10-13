export type TrashType = "company" | "project" | "procurement" | "document" | "banner";

export interface TrashItem {
    id: string;
    type: TrashType;
    name: string;
    deletedAt: string;
    deletedBy?: string;
    originalId: string;
}

export interface TrashState {
    items: TrashItem[];
    isLoading: boolean;
    isBusy: boolean;
    error: string | null;
}

export interface SyncItem {
    id: string;
    entityType: string;
    action: string;
    name: string;
    status: "pending" | "syncing" | "synced" | "error";
    error?: string;
}

class ActivityIndicatorState {
    items = $state<SyncItem[]>([]);
    syncing = $state(false);

    addItem(item: Omit<SyncItem, "status">) {
        this.items = [...this.items, { ...item, status: "pending" }];
    }

    updateStatus(id: string, status: SyncItem["status"], error?: string) {
        this.items = this.items.map(i => i.id === id ? { ...i, status, error } : i);
    }

    removeItem(id: string) {
        this.items = this.items.filter(i => i.id !== id);
    }

    clearSynced() {
        this.items = this.items.filter(i => i.status !== "synced");
    }

    get pending() { return this.items.filter(i => i.status === "pending" || i.status === "syncing").length; }
    get hasError() { return this.items.some(i => i.status === "error"); }
}

export const activityState = new ActivityIndicatorState();

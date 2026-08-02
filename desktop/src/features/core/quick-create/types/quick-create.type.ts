export interface QuickAction {
    id: string;
    label: string;
    icon: string;
    description?: string;
    path: string;
    shortcut?: string;
}

export interface QuickCreateState {
    isOpen: boolean;
    actions: QuickAction[];
    recentActions: string[];
}

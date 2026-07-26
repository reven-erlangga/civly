export interface ContextMenuAction {
    label: string;
    icon?: any;
    action?: () => void;
    danger?: boolean;
}

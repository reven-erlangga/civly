export interface TableColumn<T = any> {
    key: string;
    label: string;
    align?: "left" | "center" | "right";
    width?: string;
    render?: (row: T) => any;
}

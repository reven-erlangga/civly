export interface TimelineItem {
    id: string;
    date: string;
    title: string;
    description: string;
    user: string;
    type: "info" | "success" | "warning" | "error";
}

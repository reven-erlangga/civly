import { getLocaleTag } from "$lib/utils/i18n";
/** Pure view formatters for the backup history (no state). */

export function getStatusClass(status: string): string {
    switch (status) {
        case "success": return "badge-success";
        case "failed": return "badge-danger";
        case "restored": return "badge-warning";
        default: return "";
    }
}

export function formatDate(dateStr: string | null): string {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    return d.toLocaleDateString(getLocaleTag(), {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export function formatSize(bytes: number): string {
    if (bytes === 0) return "0 B";
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), sizes.length - 1);
    const value = bytes / Math.pow(1024, i);
    return `${value.toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

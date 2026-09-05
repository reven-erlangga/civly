/**
 * Status-based color and style utilities.
 *
 * Used by Timeline, Properties, and other components that render
 * status-dependent visual indicators.
 */

/** Map a status type to its CSS color variable. */
export function indicatorColor(type: string): string {
    const map: Record<string, string> = {
        success: "var(--color-success)",
        warning: "var(--color-warning)",
        error: "var(--color-danger)",
    };
    return map[type] || "var(--accent)";
}

/** Return inline style string for a status badge. */
export function getStatusStyle(status: string): string {
    const s = status ? status.toLowerCase() : "";
    if (s === "active" || s === "completed")
        return "color: var(--color-success); background: color-mix(in srgb, var(--color-success) 10%, transparent);";
    if (s === "maintenance" || s === "draft")
        return "color: var(--color-warning); background: color-mix(in srgb, var(--color-warning) 10%, transparent);";
    return "color: var(--color-danger); background: color-mix(in srgb, var(--color-danger) 10%, transparent);";
}

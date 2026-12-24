import { t } from "$lib/utils/i18n";
/**
 * Navigation metadata — single source of truth for every page/tab in the app.
 *
 * Pure data on purpose: no `.svelte` imports here, so it can be unit-tested in
 * Node without compiling components. The component map lives in
 * `pages.components.ts`.
 *
 * Adding a page = add one entry here (+ one entry in `pages.components.ts`).
 * Sidebar, navbar, search, deep links and the tab workspace all read from this
 * list instead of duplicating paths/labels/icons.
 */

export type PageId =
    | "dashboard"
    | "companies"
    | "files"
    | "procurement"
    | "reports"
    | "logs"
    | "backup"
    | "settings"
    | "notes"
    | "events"
    | "trash";

export type PageGroup = "general" | "analytics" | "administration" | "utility";

export interface PageMeta {
    /** Stable tab/page id. Also used as the default tab id. */
    id: PageId;
    /** Canonical path (without query string). */
    path: string;
    /** Extra paths that resolve to this page (e.g. `/assets`). */
    aliases?: string[];
    /** i18n key for the tab title / nav label. */
    titleKey: string;
    /** Fallback title if the locale key is missing. */
    fallbackTitle: string;
    /** DynamicIcon name. */
    icon: string;
    /** Sidebar section. `utility` = navbar/search only, not rendered in the sidebar. */
    group: PageGroup;
    /** Sort order inside the group. */
    order: number;
}

/** Sidebar section headings. `utility` has no heading (navbar/search only). */
export const GROUP_TITLE_KEYS: Record<PageGroup, string | null> = {
    general: "sidebar.general",
    analytics: "sidebar.analytics",
    administration: "sidebar.administration",
    utility: null,
};

export const PAGES: readonly PageMeta[] = [
    {
        id: "dashboard",
        path: "/",
        titleKey: "sidebar.dashboard",
        fallbackTitle: "Dashboard",
        icon: "m-grid",
        group: "general",
        order: 10,
    },
    {
        id: "companies",
        path: "/companies",
        aliases: ["/assets"],
        titleKey: "sidebar.company",
        fallbackTitle: "Companies",
        icon: "building",
        group: "general",
        order: 20,
    },
    {
        id: "files",
        path: "/files",
        titleKey: "sidebar.documents",
        fallbackTitle: "Documents",
        icon: "folder",
        group: "general",
        order: 30,
    },
    {
        id: "procurement",
        path: "/procurement",
        titleKey: "sidebar.procurement",
        fallbackTitle: "Procurement",
        icon: "tag",
        group: "general",
        order: 40,
    },
    {
        id: "reports",
        path: "/reports",
        titleKey: "sidebar.systemStats",
        fallbackTitle: "System Stats",
        icon: "m-chart",
        group: "analytics",
        order: 10,
    },
    {
        id: "logs",
        path: "/logs",
        titleKey: "sidebar.activityLogs",
        fallbackTitle: "Activity Logs",
        icon: "m-list",
        group: "analytics",
        order: 20,
    },
    {
        id: "backup",
        path: "/backup",
        titleKey: "sidebar.backupRestore",
        fallbackTitle: "Backup & Restore",
        icon: "m-cloud",
        group: "administration",
        order: 10,
    },
    {
        id: "settings",
        path: "/settings",
        titleKey: "sidebar.preferences",
        fallbackTitle: "Preferences",
        icon: "m-gear",
        group: "administration",
        order: 20,
    },
    {
        id: "notes",
        path: "/notes",
        titleKey: "navbar.stickyNotes",
        fallbackTitle: "Sticky Notes",
        icon: "m-edit",
        group: "utility",
        order: 10,
    },
    {
        id: "events",
        path: "/events",
        titleKey: "navbar.events",
        fallbackTitle: t('events.title'),
        icon: "m-calendar",
        group: "utility",
        order: 20,
    },
    {
        id: "trash",
        path: "/trash",
        titleKey: "navbar.recycleBin",
        fallbackTitle: "Recycle Bin",
        icon: "m-trash",
        group: "utility",
        order: 30,
    },
];

const BY_ID = new Map<PageId, PageMeta>(PAGES.map((page) => [page.id, page]));

const BY_PATH = new Map<string, PageMeta>();
for (const page of PAGES) {
    BY_PATH.set(page.path, page);
    for (const alias of page.aliases ?? []) BY_PATH.set(alias, page);
}

export function getPageMeta(id: PageId): PageMeta {
    const page = BY_ID.get(id);
    if (!page) throw new Error(`Unknown page id: ${id}`);
    return page;
}

/**
 * Resolve a tab path (which may carry `?id=...`) to its page metadata.
 * Returns `null` for unknown paths — callers decide the fallback.
 */
export function resolvePage(pathWithQuery: string): PageMeta | null {
    if (!pathWithQuery) return null;
    const basePath = pathWithQuery.split("?")[0];
    return BY_PATH.get(basePath) ?? null;
}

/** Pages in a group, sorted by `order`. */
export function pagesInGroup(group: PageGroup): PageMeta[] {
    return PAGES.filter((page) => page.group === group).sort(
        (a, b) => a.order - b.order,
    );
}

/**
 * Open a page in the tab workspace using registry metadata.
 *
 * Call sites should use this instead of `tabsState.openTab(id, title, path,
 * icon)` so title/icon/path never drift from `pages.meta.ts`.
 */
import { tabsState } from "$lib/stores/tabs/tabs.svelte";
import { t } from "$lib/utils/i18n";

import { getPageMeta, type PageId } from "./pages.meta";

export interface OpenPageOptions {
    /** Tab id, defaults to the page id. Use for per-entity tabs (`company-<id>`). */
    tabId?: string;
    /** Path to store on the tab (may include `?id=...`). Defaults to the page path. */
    path?: string;
    /** Title override; defaults to the localized `titleKey`. */
    title?: string;
    /** Parent tab id, used to restore focus when a child tab is closed. */
    parentId?: string;
}

export function openPage(id: PageId, options: OpenPageOptions = {}): void {
    const meta = getPageMeta(id);
    tabsState.openTab(
        options.tabId ?? meta.id,
        options.title ?? t(meta.titleKey),
        options.path ?? meta.path,
        meta.icon,
        options.parentId ? { parentId: options.parentId } : undefined,
    );
}

/**
 * Page id → Svelte component map.
 *
 * This is the ONLY navigation module that imports `.svelte` files, which keeps
 * `pages.meta.ts` unit-testable in Node. The route files stay thin adapters
 * around feature slices (see the `+page.svelte` files under `src/routes`).
 */
import type { Component } from "svelte";

import type { PageId } from "./pages.meta";

type PageModule = { default: Component<any> };

/**
 * Lazy page loaders. Every page is a separate chunk so the startup bundle only
 * pays for the shell, not for every route (and their heavy dependencies).
 */
const LOADERS: Record<PageId, () => Promise<PageModule>> = {
    dashboard: () => import("../../routes/+page.svelte"),
    companies: () => import("../../routes/companies/+page.svelte"),
    files: () => import("../../routes/files/+page.svelte"),
    events: () => import("../../routes/events/+page.svelte"),
    notes: () => import("../../routes/notes/+page.svelte"),
    backup: () => import("../../routes/backup/+page.svelte"),
    trash: () => import("../../routes/trash/+page.svelte"),
    settings: () => import("../../routes/settings/+page.svelte"),
    reports: () => import("../../routes/reports/+page.svelte"),
    logs: () => import("../../routes/logs/+page.svelte"),
    procurement: () =>
        import("../../features/management/procurement/read/Index.svelte"),
};

const cache = new Map<PageId, Component<any>>();
const inFlight = new Map<PageId, Promise<Component<any>>>();

/** Synchronous lookup for pages that already finished loading. */
export function getCachedPageComponent(id: PageId): Component<any> | null {
    return cache.get(id) ?? null;
}

/** Load (or reuse) a page component. Concurrent calls share one import. */
export function loadPageComponent(id: PageId): Promise<Component<any>> {
    const cached = cache.get(id);
    if (cached) return Promise.resolve(cached);

    const pending = inFlight.get(id);
    if (pending) return pending;

    const promise = LOADERS[id]()
        .then((module) => {
            cache.set(id, module.default);
            inFlight.delete(id);
            return module.default;
        })
        .catch((error) => {
            inFlight.delete(id);
            throw error;
        });

    inFlight.set(id, promise);
    return promise;
}

/** Warm a page chunk without rendering it (hover/focus prefetch). */
export function prefetchPageComponent(id: PageId): void {
    if (cache.has(id) || inFlight.has(id)) return;
    loadPageComponent(id).catch(() => {});
}

/** @internal Test helper to reset the loader cache between tests. */
export function _resetPageComponentCache(): void {
    cache.clear();
    inFlight.clear();
}

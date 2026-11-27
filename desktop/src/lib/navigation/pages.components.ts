/**
 * Page id → Svelte component map.
 *
 * This is the ONLY navigation module that imports `.svelte` files, which keeps
 * `pages.meta.ts` unit-testable in Node. The route files stay thin adapters
 * around feature slices (see the `+page.svelte` files under `src/routes`).
 */
import type { Component } from "svelte";

import Dashboard from "../../routes/+page.svelte";
import Companies from "../../routes/companies/+page.svelte";
import Files from "../../routes/files/+page.svelte";
import Events from "../../routes/events/+page.svelte";
import Notes from "../../routes/notes/+page.svelte";
import Backup from "../../routes/backup/+page.svelte";
import Trash from "../../routes/trash/+page.svelte";
import Settings from "../../routes/settings/+page.svelte";
import Reports from "../../routes/reports/+page.svelte";
import Logs from "../../routes/logs/+page.svelte";
import Procurement from "../../features/management/procurement/read/Index.svelte";

import type { PageId } from "./pages.meta";

const COMPONENTS: Record<PageId, Component<any>> = {
    dashboard: Dashboard,
    companies: Companies,
    files: Files,
    procurement: Procurement,
    reports: Reports,
    logs: Logs,
    backup: Backup,
    settings: Settings,
    notes: Notes,
    events: Events,
    trash: Trash,
};

export function getPageComponent(id: PageId): Component<any> {
    return COMPONENTS[id];
}

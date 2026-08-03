/**
 * Maps route paths to their corresponding page components.
 * Centralizes all page imports so +layout.svelte stays lean.
 */
import Dashboard from "../../routes/+page.svelte";
import Companies from "../../routes/companies/+page.svelte";
import Maintenance from "../../routes/maintenance/+page.svelte";
import Events from "../../routes/events/+page.svelte";
import Notes from "../../routes/notes/+page.svelte";
import Files from "../../routes/files/+page.svelte";
import Projects from "../../routes/projects/+page.svelte";
import Procurement from "../../features/management/procurement/Index.svelte";
import Backup from "../../routes/backup/+page.svelte";
import Trash from "../../routes/trash/+page.svelte";
import Settings from "../../routes/settings/+page.svelte";
import Reports from "../../routes/reports/+page.svelte";
import Logs from "../../routes/logs/+page.svelte";
import Banner from "../../features/content/banner/Index.svelte";

const routeMap: Record<string, any> = {
    "/": Dashboard,
    "/assets": Companies,
    "/companies": Companies,
    "/maintenance": Maintenance,
    "/events": Events,
    "/notes": Notes,
    "/files": Files,
    "/projects": Projects,
    "/procurement": Procurement,
    "/backup": Backup,
    "/trash": Trash,
    "/settings": Settings,
    "/reports": Reports,
    "/logs": Logs,
    "/banner": Banner,
};

export function getComponent(path: string): any {
    const basePath = path.split("?")[0];
    return routeMap[basePath] ?? Dashboard;
}

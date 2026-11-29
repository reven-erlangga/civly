import { t } from "$lib/utils/i18n";
import { openPage } from "$lib/navigation/open-page";
import type { PageId } from "$lib/navigation/pages.meta";

export interface NavigationItem {
    id: string;
    name: string;
    category: string;
    icon: string;
    action: () => void;
}

/**
 * Default command-palette entries. Every entry opens a real page — no
 * placeholder actions (the old "Ekspor Data ke CSV" only showed an alert).
 */
class NavigationState {
    get defaultItems(): NavigationItem[] {
        const navigation = t("search.navigation");
        const item = (id: PageId, name: string, icon: string): NavigationItem => ({
            id,
            name,
            category: navigation,
            icon,
            action: () => openPage(id),
        });

        return [
            item("dashboard", t("sidebar.dashboard"), "grid"),
            item("companies", t("sidebar.company"), "box"),
            item("files", t("sidebar.documents"), "file"),
            item("procurement", t("sidebar.procurement"), "tag"),
            item("events", t("events.title"), "calendar"),
            item("notes", t("navbar.stickyNotes"), "file"),
            item("trash", t("navbar.recycleBin"), "tool"),
            item("reports", t("sidebar.systemStats"), "tool"),
            item("logs", t("sidebar.activityLogs"), "download"),
            item("backup", t("sidebar.backupRestore"), "download"),
            item("settings", t("sidebar.preferences"), "tool"),
        ];
    }

    getFilteredItems(query: string): NavigationItem[] {
        const lowerQuery = query.toLowerCase().trim();
        return this.defaultItems.filter((r) => r.name.toLowerCase().includes(lowerQuery));
    }
}

export const navigationState = new NavigationState();

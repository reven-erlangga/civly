import { t } from "$lib/utils/i18n";
import { tabsState } from "$lib/stores/tabs.svelte";
import { uiState } from "$lib/stores/ui.svelte";

export interface NavigationItem {
    id: string;
    name: string;
    category: string;
    icon: string;
    action: () => void;
}

class NavigationState {
    get defaultItems(): NavigationItem[] {
        return [
            {
                id: "dash",
                name: t("search.goToDashboard"),
                category: t("search.navigation"),
                icon: "grid",
                action: () =>
                    tabsState.openTab(
                        "dashboard",
                        "Dashboard",
                        "/",
                        "m-grid",
                    ),
            },
            {
                id: "companies",
                name: t("search.inventoryAssets"),
                category: t("search.navigation"),
                icon: "box",
                action: () =>
                    tabsState.openTab(
                        "companies",
                        "Company",
                        "/companies",
                        "m-box",
                    ),
            },
            {
                id: "maint",
                name: t("search.maintenanceLogs"),
                category: t("search.navigation"),
                icon: "tool",
                action: () =>
                    tabsState.openTab(
                        "maintenance",
                        "Maintenance",
                        "/maintenance",
                        "m-tool",
                    ),
            },
            {
                id: "add",
                name: t("search.addNewAsset"),
                category: t("search.actions"),
                icon: "plus",
                action: () => {
                    uiState.openQuickActions();
                },
            },
            {
                id: "export",
                name: t("search.exportData"),
                category: t("search.actions"),
                icon: "download",
                action: () => {
                    alert("Exporting data...");
                },
            },
        ];
    }

    getFilteredItems(query: string): NavigationItem[] {
        const lowerQuery = query.toLowerCase().trim();
        return this.defaultItems.filter((r) => r.name.toLowerCase().includes(lowerQuery));
    }
}

export const navigationState = new NavigationState();

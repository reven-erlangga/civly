import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockTabsState } = vi.hoisted(() => ({
    mockTabsState: { openTab: vi.fn() },
}));

vi.mock("$lib/stores/tabs/tabs.svelte", () => ({ tabsState: mockTabsState }));
vi.mock("$lib/utils/i18n", () => ({
    t: (key: string) => `t:${key}`,
}));

import { navigationState } from "./navigation.stores";

describe("navigation.stores", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("lists every primary page and no placeholder actions", () => {
        const ids = navigationState.defaultItems.map((i) => i.id);

        expect(ids).toEqual([
            "dashboard",
            "companies",
            "files",
            "procurement",
            "events",
            "notes",
            "trash",
            "reports",
            "logs",
            "backup",
            "settings",
        ]);
        // The old fake "Ekspor Data ke CSV" entry is gone.
        expect(ids).not.toContain("export");
        expect(
            navigationState.defaultItems.every(
                (item) => item.name.length > 0 && item.category.length > 0,
            ),
        ).toBe(true);
    });

    it("getFilteredItems matches case-insensitively on the translated name", () => {
        expect(navigationState.getFilteredItems("")).toHaveLength(
            navigationState.defaultItems.length,
        );

        // Every entry maps to t:<titleKey>, so filtering by the key segment works.
        expect(navigationState.getFilteredItems("sidebar.company")).toHaveLength(1);
        expect(navigationState.getFilteredItems("no-such-item")).toHaveLength(0);
    });

    it("dashboard action opens the dashboard tab", () => {
        navigationState.defaultItems.find((i) => i.id === "dashboard")!.action();

        expect(mockTabsState.openTab).toHaveBeenCalledWith(
            "dashboard",
            "t:sidebar.dashboard",
            "/",
            "m-grid",
            undefined,
        );
    });

    it("documents action opens the files tab", () => {
        navigationState.defaultItems.find((i) => i.id === "files")!.action();

        expect(mockTabsState.openTab).toHaveBeenCalledWith(
            "files",
            "t:sidebar.documents",
            "/files",
            "folder",
            undefined,
        );
    });
});

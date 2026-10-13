import { describe, it, expect, vi } from "vitest";

const { mockTabsState, mockUiState } = vi.hoisted(() => ({
    mockTabsState: { openTab: vi.fn() },
    mockUiState: { openQuickActions: vi.fn() },
}));

vi.mock("$lib/stores/tabs.svelte", () => ({ tabsState: mockTabsState }));
vi.mock("$lib/stores/ui.svelte", () => ({ uiState: mockUiState }));
vi.mock("$lib/utils/i18n", () => ({
    t: (key: string) => `t:${key}`,
}));

import { navigationState } from "./navigation.stores";

describe("navigation.stores", () => {
    it("builds default navigation and action items", () => {
        const items = navigationState.defaultItems;
        const ids = items.map((i) => i.id);

        expect(ids).toEqual(["dash", "companies", "add", "export"]);
        expect(items.every((i) => i.name.length > 0 && i.category.length > 0)).toBe(true);
    });

    it("getFilteredItems matches case-insensitively on the translated name", () => {
        const all = navigationState.getFilteredItems("");
        expect(all).toHaveLength(4);

        // "t:search.goToDashboard" is the translated name of the dashboard item.
        expect(navigationState.getFilteredItems("GoToDash")).toHaveLength(1);
        expect(navigationState.getFilteredItems("no-such-item")).toHaveLength(0);
    });

    it("dashboard action opens the dashboard tab", () => {
        navigationState.defaultItems.find((i) => i.id === "dash")!.action();

        expect(mockTabsState.openTab).toHaveBeenCalledWith("dashboard", "Dashboard", "/", "m-grid");
    });

    it("add action opens quick actions", () => {
        navigationState.defaultItems.find((i) => i.id === "add")!.action();

        expect(mockUiState.openQuickActions).toHaveBeenCalled();
    });
});

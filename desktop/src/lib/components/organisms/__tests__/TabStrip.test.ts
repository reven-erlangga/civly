import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import TabStrip from "../TabStrip.svelte";

const mocks = vi.hoisted(() => {
  const tabs: any[] = [];
  let activeTabId = "a";
  return {
    tabs,
    getActiveTabId: () => activeTabId,
    setActiveTabId: (v: string) => { activeTabId = v; },
    closeTab: vi.fn(),
    setActive: vi.fn(),
    togglePin: vi.fn(),
    moveTab: vi.fn(),
  };
});

vi.mock("$lib/stores/tabs.svelte", () => ({
  tabsState: {
    get tabs() { return mocks.tabs; },
    get activeTabId() { return mocks.getActiveTabId(); },
    closeTab: mocks.closeTab,
    setActive: mocks.setActive,
    togglePin: mocks.togglePin,
    moveTab: mocks.moveTab,
  },
}));

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: { blockingOverlayActive: false, isBackendConnected: true },
}));

vi.mock("../../../../features/core/context-menu/show/stores/context-menu.stores.svelte", () => ({
  contextMenuState: { show: vi.fn() },
}));

describe("TabStrip", () => {
  beforeEach(() => {
    mocks.tabs.length = 0;
    mocks.tabs.push(
      { id: "a", title: "Alpha", path: "/a", icon: "m-grid", pinned: false },
      { id: "b", title: "Beta", path: "/b", icon: "m-grid", pinned: false },
      { id: "pinned", title: "Pinned", path: "/p", icon: "m-grid", pinned: true },
    );
    mocks.setActiveTabId("a");
    vi.clearAllMocks();
  });

  afterEach(() => cleanup());

  it("renders all unpinned tabs and hides pinned titles", () => {
    render(TabStrip);
    expect(screen.getByText("Alpha")).toBeTruthy();
    expect(screen.getByText("Beta")).toBeTruthy();
    expect(screen.queryByText("Pinned")).toBeNull();
  });

  it("marks the active tab", () => {
    render(TabStrip);
    const activeEl = screen.getByText("Alpha").closest(".tab-item");
    expect(activeEl?.classList.contains("active")).toBe(true);
  });

  it("setActive on click", async () => {
    render(TabStrip);
    await fireEvent.click(screen.getByText("Beta"));
    expect(mocks.setActive).toHaveBeenCalledWith("b");
  });

  it("closes a tab via close button", async () => {
    render(TabStrip);
    const closeButtons = screen.getAllByLabelText("Close tab");
    await fireEvent.click(closeButtons[0]);
    expect(mocks.closeTab).toHaveBeenCalledWith("a");
  });

  it("closes a tab on middle click", async () => {
    render(TabStrip);
    await fireEvent.mouseDown(screen.getByText("Beta"), { button: 1 });
    expect(mocks.closeTab).toHaveBeenCalledWith("b");
  });

  it("does not close on left click", async () => {
    render(TabStrip);
    await fireEvent.mouseDown(screen.getByText("Beta"), { button: 0 });
    expect(mocks.closeTab).not.toHaveBeenCalled();
  });

  it("shows context menu on right click", async () => {
    const { contextMenuState } = await import("../../../../features/core/context-menu/show/stores/context-menu.stores.svelte");
    render(TabStrip);
    await fireEvent.contextMenu(screen.getByText("Alpha"));
    expect(contextMenuState.show).toHaveBeenCalled();
  });

  it("shows pin indicator for pinned tabs", () => {
    render(TabStrip);
    expect(document.querySelector(".pin-indicator")).toBeTruthy();
  });
});

import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";
import Sidebar from "../Sidebar.svelte";

// Mock i18n module — provides `t` as a plain function for Svelte 5
vi.mock("$lib/utils/i18n", () => {
  return {
    t: (key: string) => {
      const map: Record<string, string> = {
        "sidebar.appTitle": "Civly Desktop",
      };
      return map[key] ?? key;
    },
    setLanguage: vi.fn(),
    getCurrentLocale: () => "id",
  };
});

// Mock tabsState (uses $state runes, not valid outside Svelte compilation)
vi.mock("$lib/stores/tabs.svelte", () => {
  return {
    tabsState: {
      activeTabId: "dashboard",
      openTab: vi.fn(),
    },
  };
});

// Mock uiState (uses $state runes)
vi.mock("$lib/stores/ui.svelte", () => {
  return {
    uiState: {
      blockingOverlayActive: false,
      openProperties: vi.fn(),
    },
  };
});

describe("Sidebar", () => {
  afterEach(() => {
    cleanup();
  });

  it("should render sidebar element", () => {
    render(Sidebar, { props: { collapsed: false } });
    const aside = document.querySelector(".sidebar-wrapper");
    expect(aside).toBeTruthy();
  });

  it("should show logo and brand name when not collapsed", () => {
    render(Sidebar, { props: { collapsed: false } });
    const logoText = screen.getByText("Civly Desktop");
    expect(logoText).toBeTruthy();
  });

  it("should show navigation sections", () => {
    render(Sidebar, { props: { collapsed: false } });
    expect(screen.getByText("sidebar.general")).toBeTruthy();
    expect(screen.getByText("sidebar.analytics")).toBeTruthy();
    expect(screen.getByText("sidebar.administration")).toBeTruthy();
  });

  it("should show nav items", () => {
    render(Sidebar, { props: { collapsed: false } });
    expect(screen.getByText("sidebar.dashboard")).toBeTruthy();
    expect(screen.getByText("sidebar.company")).toBeTruthy();
    expect(screen.getByText("sidebar.documents")).toBeTruthy();
    expect(screen.getByText("sidebar.projects")).toBeTruthy();
    expect(screen.getByText("sidebar.tickets")).toBeTruthy();
  });

  it("should hide text labels when collapsed=true", () => {
    render(Sidebar, { props: { collapsed: true } });
    // Logo text should be hidden
    expect(screen.queryByText("AssetMaster")).toBeNull();
    // Section titles should be hidden
    expect(screen.queryByText("sidebar.general")).toBeNull();
    // Nav item labels should be hidden
    expect(screen.queryByText("sidebar.dashboard")).toBeNull();
  });

  it("should render ComputerSpecButton in footer", () => {
    render(Sidebar, { props: { collapsed: false } });
    const footer = document.querySelector(".sidebar-footer");
    expect(footer).toBeTruthy();
  });

  it("should show context menu on right-click of nav items", async () => {
    render(Sidebar, { props: { collapsed: false } });
    const navItem = document.querySelector(".nav-item");
    expect(navItem).toBeTruthy();

    navItem!.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, clientX: 100, clientY: 200 }),
    );
    await tick();

    const contextMenu = document.querySelector(".context-menu");
    expect(contextMenu).toBeTruthy();
  });

  it("should close context menu on window click", async () => {
    render(Sidebar, { props: { collapsed: false } });

    // Open context menu first
    const navItem = document.querySelector(".nav-item");
    navItem!.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, clientX: 100, clientY: 200 }),
    );
    await tick();

    expect(document.querySelector(".context-menu")).toBeTruthy();

    // Click on window to close
    window.dispatchEvent(new MouseEvent("click"));
    await tick();

    expect(document.querySelector(".context-menu")).toBeFalsy();
  });
});

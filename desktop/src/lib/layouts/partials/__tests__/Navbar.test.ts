import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";
import Navbar from "../Navbar.svelte";

// Mock i18n module — provides `t` as a plain function for Svelte 5
vi.mock("$lib/utils/i18n", () => {
  return {
    t: (key: string) => {
      const map: Record<string, string> = {
        "navbar.notifications": "Notifications",
        "navbar.moreActions": "More Actions",
        "navbar.quickActions": "Quick Actions",
        "navbar.searchPlaceholder": "Smart Quick Search",
      };
      return map[key] ?? key;
    },
    setLanguage: vi.fn(),
    getCurrentLocale: () => "id",
  };
});

describe("Navbar", () => {
  afterEach(() => {
    cleanup();
  });

  it("should render the header element", () => {
    render(Navbar);
    const header = document.querySelector("header");
    expect(header).toBeTruthy();
  });

  it("should show the active tab title from tabsState", () => {
    render(Navbar);
    expect(screen.getByText("Dashboard")).toBeTruthy();
  });

  it("should render the notification bell button", () => {
    render(Navbar);
    const bellBtn = screen.getByTitle("Notifications");
    expect(bellBtn).toBeTruthy();
  });

  it("should render the quick create index (gear icon with Quick Actions title)", () => {
    render(Navbar);
    const quickCreate = screen.getByTitle("Quick Actions");
    expect(quickCreate).toBeTruthy();
  });

  it("should render the search input on large screens", () => {
    render(Navbar);
    // SearchInput renders an input with placeholder "Smart Quick Search"
    const searchInput = screen.getByPlaceholderText("Smart Quick Search");
    expect(searchInput).toBeTruthy();
  });

  it("should display the brand text", () => {
    render(Navbar);
    // t('navbar.brand') returns the key itself since we mock t to return the key
    expect(screen.getByText("navbar.brand")).toBeTruthy();
  });

  it("should display the active tab title in breadcrumb", () => {
    render(Navbar);
    const tabTitle = screen.getByText("Dashboard");
    expect(tabTitle).toBeTruthy();
  });

  it("should render the overflow menu button at narrow widths", async () => {
    render(Navbar);

    // Set window width to trigger overflow (at 800px: overflowCount = items.length - 1 = 4)
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 800,
    });
    window.dispatchEvent(new Event("resize"));
    await tick();

    // The overflow button uses MoreHorizontal icon with title "More Actions"
    const moreBtn = screen.getByTitle("More Actions");
    expect(moreBtn).toBeTruthy();
  });
});

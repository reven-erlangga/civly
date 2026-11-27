import { describe, it, expect, vi, beforeEach } from "vitest";
import { onMount } from "svelte";
import { onOpenUrl, getCurrent } from "@tauri-apps/plugin-deep-link";
import { t } from "$lib/utils/i18n";

// --- Mock classes (own properties + prototype methods) ---

class MockTabsState {
  tabs: Array<{ id: string; title: string; path: string; icon: string; pinned?: boolean }> = [
    { id: "dashboard", title: "Dashboard", path: "/", icon: "m-grid", pinned: false },
  ];
  activeTabId = "dashboard";

  openTab(id: string, title: string, path: string, icon: string) {
    const existing = this.tabs.find((t) => t.id === id);
    if (!existing) {
      this.tabs.push({ id, title, path, icon, pinned: false });
    }
    this.activeTabId = id;
  }
}

// --- Refs to swap instances in beforeEach ---
let currentTabs: MockTabsState = new MockTabsState();
const toastShow = vi.fn();

vi.mock("@tauri-apps/plugin-deep-link", () => ({
  onOpenUrl: vi.fn(),
  getCurrent: vi.fn(),
}));

// Mock Svelte onMount — execute callback immediately, store cleanup
vi.mock("svelte", () => ({
  onMount: vi.fn((fn: () => (() => void) | void) => {
    const cleanup = fn();
    if (typeof cleanup === "function") {
      (onMount as any)._cleanup = cleanup;
    }
  }),
}));

vi.mock("$lib/stores/tabs/tabs.svelte", () => ({
  get tabsState() {
    return currentTabs;
  },
}));

vi.mock("$lib/stores/toast/toast.svelte", () => ({
  toastState: {
    show: (...args: unknown[]) => toastShow(...args),
  },
}));

// Helper to access cleanup registered by last onMount call
function getOnMountCleanup(): (() => void) | undefined {
  return (onMount as any)._cleanup;
}

describe("useDeepLink", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (onMount as any)._cleanup = undefined;
    currentTabs = new MockTabsState();
  });

  describe("handleDeepLinkUrl (via onMount getCurrent)", () => {
    it("opens the registry page tab for a valid page path", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://companies"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2);
      });

      expect(currentTabs.tabs[1].id).toBe("companies");
      expect(currentTabs.tabs[1].title).toBe(t("sidebar.company"));
      expect(currentTabs.tabs[1].path).toBe("/companies");
      expect(currentTabs.tabs[1].icon).toBe("building");
      expect(currentTabs.activeTabId).toBe("companies");
    });

    it("opens an entity tab and keeps the id in the path", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://companies?id=ABC-1"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2);
      });

      expect(currentTabs.tabs[1].id).toBe("companies-ABC-1");
      expect(currentTabs.tabs[1].title).toBe("ABC-1");
      expect(currentTabs.tabs[1].path).toBe("/companies?id=ABC-1");
      expect(currentTabs.activeTabId).toBe("companies-ABC-1");
    });

    it("encodes the id when building the tab path", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://companies?id=a%20b"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2);
      });

      expect(currentTabs.tabs[1].path).toBe("/companies?id=a%20b");
    });

    it("ignores non-civly urls", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["https://example.com?id=PR-001"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(1);
      });
      expect(currentTabs.activeTabId).toBe("dashboard");
    });

    it("shows a toast and opens no tab for an unknown target", async () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://open?id=PR-001"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(toastShow).toHaveBeenCalledOnce();
      });

      expect(toastShow).toHaveBeenCalledWith(t("common.dataNotFound"), "error");
      expect(currentTabs.tabs).toHaveLength(1);
      expect(currentTabs.activeTabId).toBe("dashboard");
      expect(warnSpy).toHaveBeenCalled();
      warnSpy.mockRestore();
    });

    it("does not resurrect the removed project feature", async () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://projects?id=PR-001"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(toastShow).toHaveBeenCalledOnce();
      });

      expect(currentTabs.tabs).toHaveLength(1);
      warnSpy.mockRestore();
    });

    it("handles malformed URL gracefully instead of crashing", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://%%" as any]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(vi.mocked(getCurrent)).toHaveBeenCalledOnce();
      });
      await new Promise((r) => setTimeout(r, 50));
      expect(currentTabs.tabs).toHaveLength(1);
      expect(currentTabs.activeTabId).toBe("dashboard");
    });

    it("resolves a bare civly:// url to the dashboard without duplicating it", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(vi.mocked(getCurrent)).toHaveBeenCalledOnce();
      });
      await new Promise((r) => setTimeout(r, 50));
      expect(currentTabs.tabs).toHaveLength(1);
      expect(currentTabs.activeTabId).toBe("dashboard");
    });

    it("handles multiple url params", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://companies?id=ABC-2&source=test"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2);
      });
      expect(currentTabs.tabs[1].path).toBe("/companies?id=ABC-2");
    });
  });

  describe("onMount integration", () => {
    it("registers onMount and calls getCurrent on startup", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue([]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      expect(vi.mocked(onMount)).toHaveBeenCalledOnce();
      expect(vi.mocked(getCurrent)).toHaveBeenCalledOnce();
    });

    it("registers onOpenUrl listener and returns an unsubscribe function", async () => {
      const unsubscribe = vi.fn();
      vi.mocked(onOpenUrl).mockResolvedValue(unsubscribe);
      vi.mocked(getCurrent).mockResolvedValue([]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(vi.mocked(onOpenUrl)).toHaveBeenCalledOnce();
      });

      const cleanup = getOnMountCleanup();
      expect(cleanup).toBeDefined();
      cleanup!();

      expect(unsubscribe).toHaveBeenCalledOnce();
    });

    it("processes deep link URLs from onOpenUrl listener", async () => {
      let listenerCb: ((urls: string[]) => void) | null = null;
      vi.mocked(onOpenUrl).mockImplementation(
        (cb: (urls: string[]) => void) => {
          listenerCb = cb;
          return Promise.resolve(vi.fn());
        },
      );
      vi.mocked(getCurrent).mockResolvedValue([]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      listenerCb!(["civly://companies?id=ABC-1"]);

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2);
      });
      expect(currentTabs.tabs[1].id).toBe("companies-ABC-1");
    });

    it("processes multiple deep link URLs from getCurrent in sequence", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue([
        "civly://companies?id=ABC-1",
        "civly://companies?id=ABC-2",
      ]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(3);
      });

      expect(currentTabs.activeTabId).toBe("companies-ABC-2");
    });

    it("does not open duplicate tabs for the same id", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue([
        "civly://companies?id=ABC-1",
        "civly://companies?id=ABC-1",
      ]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2);
      });
    });

    it("logs getCurrent errors without crashing", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockRejectedValue(new Error("Tauri not available"));

      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith(
          "Failed to get current deep link URLs:",
          expect.any(Error),
        );
      });

      expect(vi.mocked(onOpenUrl)).toHaveBeenCalledOnce();

      errorSpy.mockRestore();
    });

    it("logs onOpenUrl errors without crashing", async () => {
      vi.mocked(onOpenUrl).mockRejectedValue(new Error("Deep link plugin not found"));
      vi.mocked(getCurrent).mockResolvedValue([]);

      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith(
          "Deep link listener registration failed:",
          expect.any(Error),
        );
      });

      errorSpy.mockRestore();
    });
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { onMount } from "svelte";
import { onOpenUrl, getCurrent } from "@tauri-apps/plugin-deep-link";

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

class MockProjectsState {
  projects: Array<{ id: string; name: string }> = [];
  constructor(projects: Array<{ id: string; name: string }>) {
    this.projects = projects;
  }
}

// --- Refs to swap instances in beforeEach ---
let currentTabs: MockTabsState = new MockTabsState();
let currentProjects: MockProjectsState = new MockProjectsState([]);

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

vi.mock("$lib/stores/tabs.svelte", () => ({
  get tabsState() {
    return currentTabs;
  },
}));

vi.mock("$lib/stores/projects.svelte", () => ({
  get projectsState() {
    return currentProjects;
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

    // Fresh store instances
    currentTabs = new MockTabsState();
    currentProjects = new MockProjectsState([
      { id: "PR-001", name: "First Project" },
      { id: "PR-002", name: "Second Project" },
    ]);
  });

  describe("handleDeepLinkUrl (via onMount getCurrent)", () => {
    it("opens a tab for a valid civly:// url with an existing project id", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://open?id=PR-001"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      // getCurrent resolves async, the deep link is processed and tab opens
      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2);
      });

      expect(currentTabs.tabs[1].id).toBe("project-PR-001");
      expect(currentTabs.tabs[1].title).toBe("First Project");
      expect(currentTabs.tabs[1].path).toBe("/projects?id=PR-001");
      expect(currentTabs.activeTabId).toBe("project-PR-001");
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

    it("does nothing when id param is missing", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://open"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(1);
      });
    });

    it("does nothing when id param is empty", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://open?id="]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(1);
      });
    });

    it("does nothing when project id does not exist", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://open?id=PR-999"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(1);
      });
    });

    it("handles malformed URL gracefully instead of crashing", async () => {
      // Under Node.js the WHATWG URL parser is lenient and may not throw,
      // but in Tauri's webview a malformed URL can throw. The code has a
      // try-catch that prevents crashes regardless.
      // Test that no crash or tab change occurs for any URL shape.
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://%%" as any]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      // Wait for URL processing then verify no tab was opened and no crash
      await vi.waitFor(() => {
        expect(vi.mocked(getCurrent)).toHaveBeenCalledOnce();
      });
      // Give the promise chain time to settle
      await new Promise((r) => setTimeout(r, 50));
      expect(currentTabs.tabs).toHaveLength(1);
      expect(currentTabs.activeTabId).toBe("dashboard");
    });

    it("handles malformed civly URL with extra segments (no id param)", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://project/PR-001"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(1);
      });
    });

    it("handles multiple url params", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://open?id=PR-002&source=test"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2);
      });
      expect(currentTabs.tabs[1].title).toBe("Second Project");
    });

    it("handles empty projects list", async () => {
      currentProjects = new MockProjectsState([]);

      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue(["civly://open?id=PR-001"]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(1);
      });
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

      // Simulate a deep link arriving while the app is running
      listenerCb!(["civly://open?id=PR-001"]);

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2);
      });
      expect(currentTabs.tabs[1].title).toBe("First Project");
    });

    it("processes multiple deep link URLs from getCurrent in sequence", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue([
        "civly://open?id=PR-001",
        "civly://open?id=PR-002",
      ]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(3); // dashboard + PR-001 + PR-002
      });

      // Last processed URL sets activeTabId
      expect(currentTabs.activeTabId).toBe("project-PR-002");
    });

    it("does not open duplicate tabs for the same id", async () => {
      vi.mocked(onOpenUrl).mockResolvedValue(vi.fn());
      vi.mocked(getCurrent).mockResolvedValue([
        "civly://open?id=PR-001",
        "civly://open?id=PR-001",
      ]);

      const { useDeepLink } = await import("./useDeepLink.svelte");
      useDeepLink();

      await vi.waitFor(() => {
        expect(currentTabs.tabs).toHaveLength(2); // dashboard + PR-001 (no duplicate)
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

      // App should still function — onOpenUrl listener is still registered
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

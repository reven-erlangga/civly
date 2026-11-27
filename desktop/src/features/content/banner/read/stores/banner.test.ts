import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { get } from "svelte/store";

const mockFetchActiveBanners = vi.fn().mockResolvedValue([]);
const mockFetchBannerById = vi.fn((...args: any[]) => undefined);
const mockSubscribeBannersStream = vi.fn((...args: any[]) => () => {});
const mockFormatGraphqlUrl = vi.fn((url: string) => `${url}/graphql`);

vi.mock("$lib/stores/ui/ui.svelte", () => ({
  uiState: { serverUrl: "http://test:8000" },
}));
vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
}));
vi.mock("../../shared/services/banner-repository.service", () => ({
  fetchActiveBanners: (...args: any[]) => mockFetchActiveBanners(...args),
  fetchBannerById: (...args: any[]) => mockFetchBannerById(...args),
  subscribeBannersStream: (...args: any[]) => mockSubscribeBannersStream(...args),
}));

import { createBannerStore, _resetTestInstance } from "./banner.stores";

describe("BannerStore", () => {
  let store: ReturnType<typeof createBannerStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    _resetTestInstance();
    store = createBannerStore();
  });

  afterEach(() => {
    store.destroy();
  });

  describe("initialization", () => {
    it("initializes with empty banners", () => {
      expect(get(store.banners)).toEqual([]);
    });
    it("initializes with loading false", () => {
      expect(get(store.loading)).toBe(false);
    });
    it("initializes with errorMessage null", () => {
      expect(get(store.errorMessage)).toBeNull();
    });
    it("initializes with showDetail false", () => {
      expect(get(store.showDetail)).toBe(false);
    });
    it("initializes with selectedBanner null", () => {
      expect(get(store.selectedBanner)).toBeNull();
    });
    it("initializes with visibleStackBanners empty", () => {
      expect(get(store.visibleStackBanners)).toEqual([]);
    });
    it("is a singleton", () => {
      const store2 = createBannerStore();
      expect(store).toBe(store2);
    });
  });

  describe("setBanners", () => {
    it("sets banners and syncs item count", () => {
      const banners = [
        { id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01" },
      ];
      store.openBannerDetail(0); // Set active to test sync
      // Access internal stack control through visible/selected calculations
      (store as any).setBanners(banners);
      expect(get(store.banners)).toHaveLength(1);
      expect(get(store.visibleStackBanners)).toHaveLength(1);
    });
  });

  describe("load", () => {
    it("sets loading state and fetches banners", async () => {
      mockFetchActiveBanners.mockResolvedValue([]);
      const promise = store.load("http://test:8000");
      expect(get(store.loading)).toBe(true);
      await promise;
      expect(get(store.loading)).toBe(false);
    });

    it("resets state when serverUrl is empty", async () => {
      await store.load("  ");
      expect(get(store.banners)).toEqual([]);
      expect(get(store.loading)).toBe(false);
    });

    it("cancels stale requests", async () => {
      vi.useFakeTimers();
      // p1 (stale) uses cache+network calls returning data A; p2 (fresh) returns data B.
      let call = 0;
      mockFetchActiveBanners.mockImplementation(() => {
        call += 1;
        const data = call <= 2
          ? [{ id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" }]
          : [{ id: "2", title: "B", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" }];
        return Promise.resolve(data);
      });
      const p1 = store.load("http://test:8000");
      const p2 = store.load("http://test:8000"); // Second load invalidates first
      await vi.runAllTimersAsync();
      await Promise.all([p1, p2]);
      // The stale first request's data (A) should be ignored; only the fresh second (B) applies.
      expect(get(store.banners)).toEqual([{ id: "2", title: "B", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" }]);
      vi.useRealTimers();
    });

    it("sets banner data on successful fetch", async () => {
      const banners = [
        { id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01" },
      ];
      mockFetchActiveBanners.mockResolvedValue(banners);
      await store.load("http://test:8000");
      expect(get(store.banners)).toEqual(banners);
      expect(get(store.errorMessage)).toBeNull();
    });

    it("sets error when fetch fails", async () => {
      mockFetchActiveBanners.mockRejectedValue(new Error("Fetch failed"));
      await store.load("http://test:8000");
      expect(get(store.banners)).toEqual([]);
      expect(get(store.errorMessage)).toBe("Fetch failed");
      expect(get(store.loading)).toBe(false);
    });

    it("handles non-Error throws in catch", async () => {
      mockFetchActiveBanners.mockRejectedValue("string error");
      await store.load("http://test:8000");
      expect(get(store.errorMessage)).toBe("string error");
    });

    it("unsubscribes existing stream before loading", async () => {
      const unsubscribeFn = vi.fn();
      mockSubscribeBannersStream.mockReturnValue(unsubscribeFn);
      mockFetchActiveBanners.mockResolvedValue([]);

      // First load to set up stream
      await store.load("http://test:8000");
      // Second load should unsubscribe old stream
      await store.load("http://test:8000");
      expect(unsubscribeFn).toHaveBeenCalled();
    });
  });

  describe("upsertStreamBanner", () => {
    it("inserts new active banner", () => {
      const banner = { id: "new", title: "New", content: "N", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01" };
      (store as any).upsertStreamBanner(banner);
      expect(get(store.banners)).toHaveLength(1);
      expect(get(store.banners)[0].id).toBe("new");
    });

    it("ignores new inactive banner", () => {
      const banner = { id: "new", title: "New", content: "N", isActive: false, startAt: null, endAt: null, createdAt: "2026-01-01" };
      (store as any).upsertStreamBanner(banner);
      expect(get(store.banners)).toHaveLength(0);
    });

    it("updates existing active banner", () => {
      const existing = { id: "1", title: "Old", content: "O", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01" };
      (store as any).setBanners([existing]);
      const updated = { ...existing, title: "Updated", content: "U" };
      (store as any).upsertStreamBanner(updated);
      expect(get(store.banners)).toHaveLength(1);
      expect(get(store.banners)[0].title).toBe("Updated");
    });

    it("removes existing banner when it becomes inactive", () => {
      const existing = { id: "1", title: "WillRemove", content: "W", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01" };
      (store as any).setBanners([existing]);
      const deactivated = { ...existing, isActive: false };
      (store as any).upsertStreamBanner(deactivated);
      expect(get(store.banners)).toHaveLength(0);
    });
  });

  describe("selectedBanner derived", () => {
    it("returns null when no banners", () => {
      expect(get(store.selectedBanner)).toBeNull();
    });

    it("returns the banner at selectedIndex", () => {
      const banners = [
        { id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01" },
        { id: "2", title: "B", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-02" },
      ];
      (store as any).setBanners(banners);
      store.openBannerDetail(1);
      expect(get(store.selectedBanner)?.id).toBe("2");
    });
  });

  describe("openBannerDetail / closeBannerDetail", () => {
    it("openBannerDetail delegates to stackControl", () => {
      (store as any).setBanners([{ id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01" }]);
      store.openBannerDetail(0);
      expect(get(store.showDetail)).toBe(true);
    });

    it("closeBannerDetail delegates to stackControl", () => {
      (store as any).setBanners([{ id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01" }]);
      store.openBannerDetail(0);
      store.closeBannerDetail();
      expect(get(store.showDetail)).toBe(false);
    });
  });

  describe("destroy", () => {
    it("unsubscribes stream", async () => {
      const unsubscribeFn = vi.fn();
      mockSubscribeBannersStream.mockReturnValue(unsubscribeFn);
      mockFetchActiveBanners.mockResolvedValue([]);
      await store.load("http://test:8000");
      store.destroy();
      expect(unsubscribeFn).toHaveBeenCalled();
    });
  });
});

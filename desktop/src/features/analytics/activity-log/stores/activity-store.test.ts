import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockFetchActivities = vi.hoisted(() => vi.fn());

vi.mock("../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => `${url}/graphql`,
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
}));

vi.mock("../services/activity-repository.service", () => ({
  fetchActivities: (...args: any[]) => mockFetchActivities(...args),
}));

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: { serverUrl: "http://test:8000" },
}));

import { createActivityStore, _resetTestInstance } from "./activity.stores";
import { FormStatus } from "@shared/type/response.type";

describe("ActivityStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetTestInstance();
  });

  describe("initialization", () => {
    it("initializes with empty activities", () => {
      const store = createActivityStore();
      expect(get(store.activities)).toEqual([]);
    });

    it("initializes with idle status", () => {
      const store = createActivityStore();
      expect(get(store.status)).toBe(FormStatus.idle);
    });

    it("initializes with loading false", () => {
      const store = createActivityStore();
      expect(get(store.isLoading)).toBe(false);
    });

    it("initializes with empty search query", () => {
      const store = createActivityStore();
      expect(get(store.searchQuery)).toBe("");
    });

    it("initializes with null selectedActivity", () => {
      const store = createActivityStore();
      expect(get(store.selectedActivity)).toBeNull();
    });

    it("returns message store", () => {
      const store = createActivityStore();
      expect(get(store.message)).toBe("");
    });

    it("is a singleton", () => {
      const store1 = createActivityStore();
      const store2 = createActivityStore();
      expect(store1).toBe(store2);
    });
  });

  describe("setSearchQuery", () => {
    it("updates the search query", () => {
      const store = createActivityStore();
      store.setSearchQuery("test");
      expect(get(store.searchQuery)).toBe("test");
    });

    it("updates to empty string", () => {
      const store = createActivityStore();
      store.setSearchQuery("something");
      store.setSearchQuery("");
      expect(get(store.searchQuery)).toBe("");
    });
  });

  describe("filteredActivities derived store", () => {
    it("returns all activities when search query is empty", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created", createdAt: "2026-01-01" },
        { id: "2", entityId: "e2", entityType: "project", action: "update", description: "Updated", createdAt: "2026-01-02" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      store.setSearchQuery("");
      const filtered = get(store.filteredActivities);
      expect(filtered).toHaveLength(2);
    });

    it("filters by description", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created Company", createdAt: "2026-01-01" },
        { id: "2", entityId: "e2", entityType: "project", action: "update", description: "Something else", createdAt: "2026-01-02" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      store.setSearchQuery("company");
      const filtered = get(store.filteredActivities);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("1");
    });

    it("filters by entityType", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created", createdAt: "2026-01-01" },
        { id: "2", entityId: "e2", entityType: "project", action: "update", description: "Updated", createdAt: "2026-01-02" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      store.setSearchQuery("project");
      const filtered = get(store.filteredActivities);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("2");
    });

    it("filters by action", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created", createdAt: "2026-01-01" },
        { id: "2", entityId: "e2", entityType: "project", action: "update", description: "Updated", createdAt: "2026-01-02" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      store.setSearchQuery("update");
      const filtered = get(store.filteredActivities);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("2");
    });

    it("returns empty when no match", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created", createdAt: "2026-01-01" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      store.setSearchQuery("nonexistent");
      const filtered = get(store.filteredActivities);
      expect(filtered).toHaveLength(0);
    });
  });

  describe("loadActivities", () => {
    it("sets loading state before fetch", async () => {
      const store = createActivityStore();
      mockFetchActivities.mockImplementation(() => new Promise(() => {})); // Never resolves
      store.loadActivities();
      expect(get(store.isLoading)).toBe(true);
      expect(get(store.status)).toBe(FormStatus.loading);
    });

    it("populates activities on success", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created", createdAt: "2026-01-01" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      expect(get(store.activities)).toEqual(activities);
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);
    });

    it("sets error status on failure", async () => {
      const store = createActivityStore();
      mockFetchActivities.mockRejectedValue(new Error("Connection failed"));
      await store.loadActivities();
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Connection failed");
    });

    it("sets fallback message when error has no message", async () => {
      const store = createActivityStore();
      mockFetchActivities.mockRejectedValue({});
      await store.loadActivities();
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Gagal memuat riwayat aktivitas.");
    });

    it("uses serverUrl from uiState", async () => {
      const store = createActivityStore();
      mockFetchActivities.mockResolvedValue([]);
      await store.loadActivities();
      expect(mockFetchActivities).toHaveBeenCalledWith("http://test:8000");
    });
  });

  describe("addActivity", () => {
    it("prepends activity to the list", () => {
      const store = createActivityStore();
      const activity1 = { id: "1", entityId: "e1", entityType: "company", action: "create", description: "First", createdAt: "2026-01-01" };
      const activity2 = { id: "2", entityId: "e2", entityType: "project", action: "update", description: "Second", createdAt: "2026-01-02" };

      store.addActivity(activity1);
      expect(get(store.activities)).toHaveLength(1);

      store.addActivity(activity2);
      expect(get(store.activities)).toHaveLength(2);
      expect(get(store.activities)[0].id).toBe("2"); // Newest first
    });

    it("preserves full Activity shape including optional fields", () => {
      const store = createActivityStore();
      const activity = {
        id: "3",
        entityId: "e3",
        entityType: "procurement",
        action: "update",
        description: "Updated procurement",
        procurementId: "pr-001",
        createdAt: "2026-03-01",
      };
      store.addActivity(activity);
      const stored = get(store.activities);
      expect(stored).toHaveLength(1);
      expect(stored[0]).toEqual(activity);
    });
  });

  describe("loadActivities message lifecycle", () => {
    it("clears message on success after prior error", async () => {
      const store = createActivityStore();
      mockFetchActivities.mockRejectedValue(new Error("prior error"));
      await store.loadActivities();
      expect(get(store.message)).toBe("prior error");

      mockFetchActivities.mockResolvedValue([]);
      await store.loadActivities();
      expect(get(store.message)).toBe("");
    });
  });

  describe("filteredActivities case insensitivity", () => {
    it("matches with all-uppercase search query", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created an item", createdAt: "2026-01-01" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      store.setSearchQuery("CREATED");
      expect(get(store.filteredActivities)).toHaveLength(1);
    });

    it("matches with mixed-case search query", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "create item", createdAt: "2026-01-01" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      store.setSearchQuery("Create Item");
      expect(get(store.filteredActivities)).toHaveLength(1);
    });

    it("matches entityType with different case", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "Company", action: "create", description: "Created", createdAt: "2026-01-01" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      store.setSearchQuery("company");
      expect(get(store.filteredActivities)).toHaveLength(1);
    });

    it("matches action with different case", async () => {
      const store = createActivityStore();
      const activities = [
        { id: "1", entityId: "e1", entityType: "project", action: "Update", description: "Updated", createdAt: "2026-01-01" },
        { id: "2", entityId: "e2", entityType: "project", action: "delete", description: "Deleted", createdAt: "2026-01-02" },
      ];
      mockFetchActivities.mockResolvedValue(activities);
      await store.loadActivities();
      store.setSearchQuery("update");
      expect(get(store.filteredActivities)).toHaveLength(1);
      expect(get(store.filteredActivities)[0].id).toBe("1");
    });
  });

  describe("singleton shared state", () => {
    it("shares state across multiple calls", () => {
      const storeA = createActivityStore();
      const storeB = createActivityStore();
      storeA.addActivity({ id: "s1", entityId: "e1", entityType: "test", action: "create", description: "Shared", createdAt: "2026-01-01" });
      expect(get(storeB.activities)).toHaveLength(1);
      expect(get(storeB.activities)[0].id).toBe("s1");
    });
  });
});

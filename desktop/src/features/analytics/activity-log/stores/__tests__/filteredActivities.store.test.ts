import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

// Mock data control
const mockStoreActivities = vi.fn();
const mockLoadActivities = vi.fn();

vi.mock("../activity.stores", () => ({
  createActivityStore: () => ({
    activities: {
      subscribe: (cb: (val: any) => void) => {
        cb(mockStoreActivities());
        return () => {};
      },
    },
    loadActivities: mockLoadActivities,
  }),
}));

vi.mock("@utils/converter.util", () => ({
  parseDate: vi.fn((dateStr: string) => new Date(dateStr).getTime()),
}));

import { filteredActivities, loadFilteredActivities } from "../filtered-activities.stores";
import type { Activity } from "../../types/activity.type";

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: "1",
    entityId: "e1",
    entityType: "company",
    action: "create",
    description: "Default description",
    createdAt: "2026-01-01",
    procurementId: null,
    ...overrides,
    // Derive entityId from id when id is overridden but entityId is not
    ...(overrides.id !== undefined && overrides.entityId === undefined
      ? { entityId: `e${overrides.id}` }
      : {}),
  };
}

describe("filteredActivities store", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    filteredActivities.set({ loading: false, error: null, data: [] });
  });

  it("initializes with empty state: loading=false, error=null, data=[]", () => {
    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.data).toEqual([]);
  });

  it("sets loading=true and error=null at start of loadFilteredActivities", async () => {
    mockStoreActivities.mockReturnValue([]);
    mockLoadActivities.mockResolvedValue(undefined);
    const promise = loadFilteredActivities("test", "All");
    expect(get(filteredActivities).loading).toBe(true);
    expect(get(filteredActivities).error).toBeNull();
    await promise;
  });

  it("loads activities via store, maps to ExtendedActivity, sorts by date, filters by search, sets result", async () => {
    const activities = [
      makeActivity({
        id: "1",
        entityType: "company",
        action: "create",
        description: "Created a new company",
        createdAt: "2026-02-01",
      }),
      makeActivity({
        id: "2",
        entityType: "project",
        action: "update",
        description: "Updated the project plan",
        createdAt: "2026-01-15",
      }),
      makeActivity({
        id: "3",
        entityType: "ticket",
        action: "delete",
        description: "Closed some ticket",
        createdAt: "2026-03-01",
      }),
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("project", "All");

    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    // Only "Updated the project plan" matches search "project"
    expect(state.data).toHaveLength(1);
    expect(state.data[0].id).toBe("2");
    // Verify ExtendedActivity mapping
    expect(state.data[0].projectName).toBe("project");
    expect(state.data[0].projectId).toBe("e2");
    expect(state.data[0].displayTitle).toBe("update");
    expect(state.data[0].displayUser).toBe("");
    expect(state.data[0].displayType).toBe("info"); // selectedType='All' -> 'info'
  });

  it("sorts activities by displayDate descending (newest first)", async () => {
    const activities = [
      makeActivity({
        id: "1",
        createdAt: "2026-01-01",
        description: "First",
      }),
      makeActivity({
        id: "2",
        createdAt: "2026-03-01",
        description: "Second",
      }),
      makeActivity({
        id: "3",
        createdAt: "2026-02-01",
        description: "Third",
      }),
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("", "All");

    const state = get(filteredActivities);
    expect(state.data.map((a) => a.id)).toEqual(["2", "3", "1"]);
  });

  it("filters by search query across displayTitle, description, projectName, displayUser", async () => {
    const activities = [
      makeActivity({
        id: "1",
        entityType: "alpha-team",
        action: "create",
        description: "Routine activity log entry",
        createdAt: "2026-01-01",
      }),
      makeActivity({
        id: "2",
        entityType: "beta-project",
        action: "update",
        description: "Something unrelated here",
        createdAt: "2026-01-02",
      }),
      makeActivity({
        id: "3",
        entityType: "gamma",
        action: "delete",
        description: "Just another entry",
        createdAt: "2026-01-03",
      }),
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("beta", "All");

    const state = get(filteredActivities);
    // Only id="2" matches via projectName (entityType="beta-project")
    expect(state.data).toHaveLength(1);
    expect(state.data[0].id).toBe("2");
  });

  it("with specific type filter (non-All) passes all activities since displayType is forced", async () => {
    // When selectedType is not 'All', all activities get displayType = selectedType.toLowerCase()
    // So ALL activities match the type filter (it becomes a no-op).
    // The only filtering that applies is the search query.
    const activities = [
      makeActivity({
        id: "1",
        action: "create",
        description: "Alpha",
        createdAt: "2026-01-01",
      }),
      makeActivity({
        id: "2",
        action: "update",
        description: "Beta",
        createdAt: "2026-01-02",
      }),
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("", "create");

    const state = get(filteredActivities);
    // Both activities pass because displayType is forced to "create" for all
    // and search is empty
    expect(state.data).toHaveLength(2);
    // All items have displayType set to selectedType
    state.data.forEach((a) => {
      expect(a.displayType).toBe("create");
    });
  });

  it("empty search query returns all activities (no search filter)", async () => {
    const activities = [
      makeActivity({ id: "1" }),
      makeActivity({ id: "2" }),
      makeActivity({ id: "3" }),
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("", "All");

    const state = get(filteredActivities);
    expect(state.data).toHaveLength(3);
  });

  it("search matches on displayTitle", async () => {
    const activities = [
      makeActivity({
        id: "1",
        action: "archived-record",
        description: "Some record",
        createdAt: "2026-01-01",
      }),
      makeActivity({
        id: "2",
        action: "other-action",
        description: "Other thing",
        createdAt: "2026-01-02",
      }),
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("archived", "All");

    const state = get(filteredActivities);
    expect(state.data).toHaveLength(1);
    expect(state.data[0].id).toBe("1");
  });

  it("search matches on description", async () => {
    const activities = [
      makeActivity({
        id: "1",
        description: "Contains unique search term",
        createdAt: "2026-01-01",
      }),
      makeActivity({
        id: "2",
        description: "Nothing special here",
        createdAt: "2026-01-02",
      }),
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("unique search", "All");

    const state = get(filteredActivities);
    expect(state.data).toHaveLength(1);
    expect(state.data[0].id).toBe("1");
  });

  it("search matches on projectName (entityType)", async () => {
    const activities = [
      makeActivity({
        id: "1",
        entityType: "top-secret-project",
        description: "Confidential",
        createdAt: "2026-01-01",
      }),
      makeActivity({
        id: "2",
        entityType: "public",
        description: "Public info",
        createdAt: "2026-01-02",
      }),
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("secret", "All");

    const state = get(filteredActivities);
    expect(state.data).toHaveLength(1);
    expect(state.data[0].id).toBe("1");
  });

  it("search is case-insensitive", async () => {
    const activities = [
      makeActivity({
        id: "1",
        description: "UPPERCASE Description",
        createdAt: "2026-01-01",
      }),
      makeActivity({
        id: "2",
        description: "lowercase description",
        createdAt: "2026-01-02",
      }),
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("DESCRIPTION", "All");

    const state = get(filteredActivities);
    expect(state.data).toHaveLength(2);
  });

  it("error path: catches error, sets data=[] and error message", async () => {
    mockLoadActivities.mockRejectedValue(new Error("Failed to load activity log"));

    await loadFilteredActivities("", "All");

    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBe("Failed to load activity log");
    expect(state.data).toEqual([]);
  });

  it("handles store.loadActivities error gracefully", async () => {
    mockLoadActivities.mockRejectedValue(new Error("Network error"));

    await loadFilteredActivities("test", "create");

    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBe("Network error");
    expect(state.data).toEqual([]);
  });

  it("calls createActivityStore and loadActivities internally", async () => {
    mockStoreActivities.mockReturnValue([]);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("", "All");

    expect(mockLoadActivities).toHaveBeenCalledTimes(1);
  });
});

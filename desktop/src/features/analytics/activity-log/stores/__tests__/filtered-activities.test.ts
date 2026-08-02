import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockStoreActivities = vi.fn();
const mockLoadActivities = vi.fn();

vi.mock("../activity.stores", () => ({
  createActivityStore: () => ({
    activities: { subscribe: (cb: any) => { cb(mockStoreActivities()); return () => {}; } },
    loadActivities: mockLoadActivities,
  }),
}));

vi.mock("../../../../../shared/utils/converter.util", () => ({
  parseDate: vi.fn((dateStr: string) => new Date(dateStr).getTime()),
}));

import { filteredActivities, loadFilteredActivities } from "../filtered-activities.stores";

describe("filteredActivities store", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    filteredActivities.set({ loading: false, error: null, data: [] });
  });

  it("initializes with empty state", () => {
    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.data).toEqual([]);
  });

  it("sets loading to true at start", async () => {
    mockStoreActivities.mockReturnValue([]);
    mockLoadActivities.mockResolvedValue(undefined);
    const promise = loadFilteredActivities("test", "All");
    expect(get(filteredActivities).loading).toBe(true);
    await promise;
  });

  it("maps activities to ExtendedActivity format on success", async () => {
    const activities = [
      { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created company", createdAt: "2026-02-01", procurementId: null },
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("", "All");
    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.data).toHaveLength(1);
    expect(state.data[0].projectName).toBe("company");
    expect(state.data[0].projectId).toBe("e1");
    expect(state.data[0].displayTitle).toBe("create");
    expect(state.data[0].displayType).toBe("info");
  });

  it("filters by search query", async () => {
    const activities = [
      { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created company", createdAt: "2026-02-01", procurementId: null },
      { id: "2", entityId: "e2", entityType: "project", action: "update", description: "Updated project", createdAt: "2026-02-02", procurementId: null },
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("company", "All");
    const state = get(filteredActivities);
    expect(state.data).toHaveLength(1);
    expect(state.data[0].id).toBe("1");
  });

  it("filters by type", async () => {
    const activities = [
      { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created", createdAt: "2026-02-01", procurementId: null },
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("", "create");
    const state = get(filteredActivities);
    expect(state.data).toHaveLength(1);
  });

  it("applies type filter with 'All' matching everything", async () => {
    const activities = [
      { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Created", createdAt: "2026-02-01", procurementId: null },
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("", "All");
    const state = get(filteredActivities);
    expect(state.data).toHaveLength(1);
  });

  it("sorts by displayDate descending", async () => {
    const activities = [
      { id: "1", entityId: "e1", entityType: "company", action: "create", description: "Older", createdAt: "2026-01-01", procurementId: null },
      { id: "2", entityId: "e2", entityType: "project", action: "update", description: "Newer", createdAt: "2026-02-01", procurementId: null },
    ];
    mockStoreActivities.mockReturnValue(activities);
    mockLoadActivities.mockResolvedValue(undefined);

    await loadFilteredActivities("", "All");
    const state = get(filteredActivities);
    expect(state.data[0].id).toBe("2");
    expect(state.data[1].id).toBe("1");
  });

  it("sets error when loadActivities fails", async () => {
    mockLoadActivities.mockRejectedValue(new Error("Connection failed"));
    await loadFilteredActivities("", "All");
    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBe("Connection failed");
    expect(state.data).toEqual([]);
  });

  it("resets loading and sets error when store loadActivities errors", async () => {
    mockLoadActivities.mockRejectedValue(new Error("Network error"));
    await loadFilteredActivities("test", "All");
    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBe("Network error");
  });
});

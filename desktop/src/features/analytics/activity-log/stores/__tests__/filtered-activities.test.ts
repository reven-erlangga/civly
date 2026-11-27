import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockFetchFiltered = vi.fn();

vi.mock("../../services/activity-repository.service", () => ({
  fetchActivitiesFiltered: (...args: any[]) => mockFetchFiltered(...args),
}));

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => `${url}/graphql`,
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
}));

vi.mock("$lib/stores/ui/ui.svelte", () => ({
  uiState: { serverUrl: "http://test:8000" },
}));

vi.mock("@utils/converter.util", () => ({
  parseDate: (dateStr: string) => new Date(dateStr).getTime(),
}));

import {
  filteredActivities,
  loadFilteredActivities,
  actionToDisplayType,
} from "../filtered-activities.stores";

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

  it("maps activities to ExtendedActivity format on success", async () => {
    const activities = [
      { id: "1", entityId: "e1", entityType: "company", action: "CREATE", description: "Created company", createdAt: "2026-02-01", procurementId: null },
    ];
    mockFetchFiltered.mockResolvedValue(activities);

    await loadFilteredActivities("", "All");
    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.data).toHaveLength(1);
    expect(state.data[0].projectName).toBe("company");
    expect(state.data[0].projectId).toBe("e1");
    expect(state.data[0].displayTitle).toBe("CREATE");
    expect(state.data[0].displayType).toBe("success");
  });

  it("filters by search query client-side", async () => {
    const activities = [
      { id: "1", entityId: "e1", entityType: "company", action: "CREATE", description: "Created company", createdAt: "2026-02-01", procurementId: null },
      { id: "2", entityId: "e2", entityType: "project", action: "UPDATE", description: "Updated project", createdAt: "2026-02-02", procurementId: null },
    ];
    mockFetchFiltered.mockResolvedValue(activities);

    await loadFilteredActivities("company", "All");
    const state = get(filteredActivities);
    expect(state.data).toHaveLength(1);
    expect(state.data[0].id).toBe("1");
  });

  it("passes an action filter to the backend for a type tab", async () => {
    mockFetchFiltered.mockResolvedValue([]);
    await loadFilteredActivities("", "Success");
    // 'Success' maps to action CREATE
    const [serverUrl, filter] = mockFetchFiltered.mock.calls[0];
    expect(serverUrl).toBe("http://test:8000");
    expect(filter.action).toBe("CREATE");
  });

  it("sorts by displayDate descending", async () => {
    const activities = [
      { id: "1", entityId: "e1", entityType: "company", action: "CREATE", description: "Older", createdAt: "2026-01-01", procurementId: null },
      { id: "2", entityId: "e2", entityType: "project", action: "UPDATE", description: "Newer", createdAt: "2026-02-01", procurementId: null },
    ];
    mockFetchFiltered.mockResolvedValue(activities);

    await loadFilteredActivities("", "All");
    const state = get(filteredActivities);
    expect(state.data[0].id).toBe("2");
    expect(state.data[1].id).toBe("1");
  });

  it("sets error when fetch fails", async () => {
    mockFetchFiltered.mockRejectedValue(new Error("Connection failed"));
    await loadFilteredActivities("", "All");
    const state = get(filteredActivities);
    expect(state.loading).toBe(false);
    expect(state.error).toBeTruthy();
    expect(state.data).toEqual([]);
  });
});

describe("actionToDisplayType", () => {
  it("maps CREATE to success", () => {
    expect(actionToDisplayType("CREATE")).toBe("success");
  });
  it("maps DELETE to error", () => {
    expect(actionToDisplayType("DELETE")).toBe("error");
  });
  it("maps UPDATE to info", () => {
    expect(actionToDisplayType("UPDATE")).toBe("info");
  });
  it("maps REVOKE to error", () => {
    expect(actionToDisplayType("REVOKE")).toBe("error");
  });
  it("defaults to info", () => {
    expect(actionToDisplayType("VIEW")).toBe("info");
  });
});

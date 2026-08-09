import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Hoisted mock refs ──

const {
  mockQuery,
  mockMutate,
  mockGetApolloClient,
  mockFormatGraphqlUrl,
  mockGetDeviceHeaders,
  mockEnqueueAndSync,
  mockRegisterSyncMutation,
} = vi.hoisted(() => ({
  mockQuery: vi.fn(),
  mockMutate: vi.fn(),
  mockGetApolloClient: vi.fn(() => ({ query: mockQuery, mutate: mockMutate })),
  mockFormatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
  mockGetDeviceHeaders: vi.fn(() => Promise.resolve({ "X-Device": "test" })),
  mockEnqueueAndSync: vi.fn(),
  mockRegisterSyncMutation: vi.fn(),
}));

// ── Module mocks ──

vi.mock("../../../../../../shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: mockGetApolloClient,
}));

vi.mock("../../../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
  getDeviceHeaders: () => mockGetDeviceHeaders(),
  enqueueAndSync: (...args: any[]) => mockEnqueueAndSync(...args),
  registerSyncMutation: (...args: any[]) => mockRegisterSyncMutation(...args),
}));

vi.mock("../../../read/graphql/procurement-milestones.graphql", () => ({
  PROCUREMENT_MILESTONES_QUERY: "PROCUREMENT_MILESTONES_QUERY_MOCK",
}));

vi.mock("../../graphql/add-procurement-milestone.graphql", () => ({
  ADD_PROCUREMENT_MILESTONE_MUTATION: "ADD_PROCUREMENT_MILESTONE_MUTATION_MOCK",
}));

vi.mock("../../../edit/graphql/update-procurement-milestone.graphql", () => ({
  UPDATE_PROCUREMENT_MILESTONE_MUTATION: "UPDATE_PROCUREMENT_MILESTONE_MUTATION_MOCK",
}));

vi.mock("../../../remove/graphql/delete-procurement-milestone.graphql", () => ({
  DELETE_PROCUREMENT_MILESTONE_MUTATION: "DELETE_PROCUREMENT_MILESTONE_MUTATION_MOCK",
}));

vi.mock("../../../read/graphql/procurement-activities.graphql", () => ({
  PROCUREMENT_ACTIVITIES_QUERY: "PROCUREMENT_ACTIVITIES_QUERY_MOCK",
}));

// ── Module under test ──

import {
  fetchMilestones,
  addMilestone,
  toggleMilestone,
  updateMilestone,
  deleteMilestone,
  fetchActivities,
} from "../milestone.service";

describe("milestone.service", () => {
  const SERVER = "http://test:8000";

  describe("module-level registration", () => {
    it("registers three sync mutations on import", () => {
      expect(mockRegisterSyncMutation).toHaveBeenCalledWith(
        "procurement_milestone", "create", "ADD_PROCUREMENT_MILESTONE_MUTATION_MOCK",
      );
      expect(mockRegisterSyncMutation).toHaveBeenCalledWith(
        "procurement_milestone", "update", "UPDATE_PROCUREMENT_MILESTONE_MUTATION_MOCK",
      );
      expect(mockRegisterSyncMutation).toHaveBeenCalledWith(
        "procurement_milestone", "delete", "DELETE_PROCUREMENT_MILESTONE_MUTATION_MOCK",
      );
      expect(mockRegisterSyncMutation).toHaveBeenCalledTimes(3);
    });
  });

  describe("fetchMilestones", () => {
    const PROC_ID = "p1";

    it("returns empty array when serverUrl is empty", async () => {
      const result = await fetchMilestones("", PROC_ID);
      expect(result).toEqual([]);
    });

    it("returns empty array when procurementId is empty", async () => {
      const result = await fetchMilestones(SERVER, "");
      expect(result).toEqual([]);
    });

    it("returns milestones on successful query", async () => {
      const milestones = [
        { id: "ms1", procurementId: PROC_ID, name: "Task A" },
        { id: "ms2", procurementId: PROC_ID, name: "Task B" },
      ];
      mockQuery.mockResolvedValue({ data: { procurementMilestones: milestones } });

      const result = await fetchMilestones(SERVER, PROC_ID);
      expect(result).toEqual(milestones);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          query: "PROCUREMENT_MILESTONES_QUERY_MOCK",
          variables: { procurementId: PROC_ID },
          fetchPolicy: "network-only",
        }),
      );
    });

    it("returns empty array when procurementMilestones is null", async () => {
      mockQuery.mockResolvedValue({ data: { procurementMilestones: null } });
      const result = await fetchMilestones(SERVER, PROC_ID);
      expect(result).toEqual([]);
    });

    it("returns empty array on query error", async () => {
      mockQuery.mockRejectedValue(new Error("Network error"));
      const result = await fetchMilestones(SERVER, PROC_ID);
      expect(result).toEqual([]);
    });
  });

  describe("addMilestone", () => {
    const PROC_ID = "p1";
    const INPUT = { name: "Task A", description: "Desc", targetDate: "2026-12-31" };

    it("returns null when serverUrl is empty", async () => {
      const result = await addMilestone("", PROC_ID, INPUT);
      expect(result).toBeNull();
    });

    it("queues locally, calls mutation, and returns created milestone", async () => {
      const created = { id: "ms1", procurementId: PROC_ID, name: "Task A", description: "Desc", targetDate: "2026-12-31" };
      mockMutate.mockResolvedValue({ data: { addProcurementMilestone: created } });

      const result = await addMilestone(SERVER, PROC_ID, INPUT);

      expect(result).toEqual(created);
      // Offline-first: enqueueAndSync called first
      expect(mockEnqueueAndSync).toHaveBeenCalledWith(
        "procurement_milestone", "create",
        { procurementId: PROC_ID, input: { name: INPUT.name, description: INPUT.description, targetDate: INPUT.targetDate } },
        SERVER,
      );
      expect(mockMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          mutation: "ADD_PROCUREMENT_MILESTONE_MUTATION_MOCK",
          variables: { procurementId: PROC_ID, input: { name: INPUT.name, description: INPUT.description, targetDate: INPUT.targetDate } },
        }),
      );
    });

    it("returns null when mutation fails", async () => {
      mockMutate.mockRejectedValue(new Error("Error"));

      const result = await addMilestone(SERVER, PROC_ID, INPUT);
      expect(result).toBeNull();
    });

    it("returns null when addProcurementMilestone is null", async () => {
      mockMutate.mockResolvedValue({ data: { addProcurementMilestone: null } });
      const result = await addMilestone(SERVER, PROC_ID, INPUT);
      expect(result).toBeNull();
    });
  });

  describe("toggleMilestone", () => {
    const MS_ID = "ms1";

    it("returns false when serverUrl is empty", async () => {
      const result = await toggleMilestone("", MS_ID, "pending");
      expect(result).toBe(false);
    });

    it("returns false when id is empty", async () => {
      const result = await toggleMilestone(SERVER, "", "pending");
      expect(result).toBe(false);
    });

    it("toggles from pending to completed and returns true", async () => {
      mockMutate.mockResolvedValue({ data: { updateProcurementMilestone: { id: MS_ID, status: "completed" } } });

      const result = await toggleMilestone(SERVER, MS_ID, "pending");
      expect(result).toBe(true);
      expect(mockEnqueueAndSync).toHaveBeenCalledWith(
        "procurement_milestone", "update",
        { id: MS_ID, input: { status: "completed" } },
        SERVER,
      );
      expect(mockMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { id: MS_ID, input: { status: "completed" } },
        }),
      );
    });

    it("toggles from completed to pending", async () => {
      mockMutate.mockResolvedValue({ data: { updateProcurementMilestone: { id: MS_ID, status: "pending" } } });

      const result = await toggleMilestone(SERVER, MS_ID, "completed");
      expect(result).toBe(true);
      expect(mockMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { id: MS_ID, input: { status: "pending" } },
        }),
      );
    });

    it("returns false when mutation throws", async () => {
      mockMutate.mockRejectedValue(new Error("Error"));
      const result = await toggleMilestone(SERVER, MS_ID, "pending");
      expect(result).toBe(false);
    });
  });

  describe("updateMilestone", () => {
    const MS_ID = "ms1";
    const INPUT = { name: "Updated", status: "completed" };

    it("returns null when serverUrl is empty", async () => {
      const result = await updateMilestone("", MS_ID, INPUT);
      expect(result).toBeNull();
    });

    it("returns null when id is empty", async () => {
      const result = await updateMilestone(SERVER, "", INPUT);
      expect(result).toBeNull();
    });

    it("queues locally, calls mutation, and returns updated milestone", async () => {
      const updated = { id: MS_ID, procurementId: "p1", name: "Updated", status: "completed" };
      mockMutate.mockResolvedValue({ data: { updateProcurementMilestone: updated } });

      const result = await updateMilestone(SERVER, MS_ID, INPUT);
      expect(result).toEqual(updated);
      expect(mockEnqueueAndSync).toHaveBeenCalledWith(
        "procurement_milestone", "update",
        { id: MS_ID, input: INPUT },
        SERVER,
      );
    });

    it("returns null when mutation fails", async () => {
      mockMutate.mockRejectedValue(new Error("Error"));
      const result = await updateMilestone(SERVER, MS_ID, INPUT);
      expect(result).toBeNull();
    });
  });

  describe("deleteMilestone", () => {
    const MS_ID = "ms1";

    it("returns false when serverUrl is empty", async () => {
      const result = await deleteMilestone("", MS_ID);
      expect(result).toBe(false);
    });

    it("returns false when id is empty", async () => {
      const result = await deleteMilestone(SERVER, "");
      expect(result).toBe(false);
    });

    it("queues locally, calls mutation, and returns true", async () => {
      mockMutate.mockResolvedValue({ data: { deleteProcurementMilestone: true } });

      const result = await deleteMilestone(SERVER, MS_ID);
      expect(result).toBe(true);
      expect(mockEnqueueAndSync).toHaveBeenCalledWith(
        "procurement_milestone", "delete",
        { id: MS_ID },
        SERVER,
      );
    });

    it("returns false when mutation throws", async () => {
      mockMutate.mockRejectedValue(new Error("Error"));
      const result = await deleteMilestone(SERVER, MS_ID);
      expect(result).toBe(false);
    });
  });

  describe("fetchActivities", () => {
    const PROC_ID = "p1";

    it("returns empty array when serverUrl is empty", async () => {
      const result = await fetchActivities("", PROC_ID);
      expect(result).toEqual([]);
    });

    it("returns activities on successful query", async () => {
      const activities = [
        { id: "a1", entityId: PROC_ID, entityType: "procurement", action: "create", description: "Created", createdAt: "2026-01-01" },
      ];
      mockQuery.mockResolvedValue({ data: { procurementActivities: activities } });

      const result = await fetchActivities(SERVER, PROC_ID);
      expect(result).toEqual(activities);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          query: "PROCUREMENT_ACTIVITIES_QUERY_MOCK",
          variables: { procurementId: PROC_ID },
          fetchPolicy: "network-only",
        }),
      );
    });

    it("returns empty array when procurementActivities is null", async () => {
      mockQuery.mockResolvedValue({ data: { procurementActivities: null } });
      const result = await fetchActivities(SERVER, PROC_ID);
      expect(result).toEqual([]);
    });

    it("returns empty array on query error", async () => {
      mockQuery.mockRejectedValue(new Error("Network error"));
      const result = await fetchActivities(SERVER, PROC_ID);
      expect(result).toEqual([]);
    });
  });
});

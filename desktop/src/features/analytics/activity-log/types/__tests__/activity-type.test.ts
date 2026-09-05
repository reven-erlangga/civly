import { describe, it, expect, expectTypeOf } from "vitest";
import type {
  Activity,
  ActivityState,
  ListActivitiesQueryData,
  ListActivitiesQueryVariables,
  ActivitiesByEntityQueryData,
  ActivitiesByEntityQueryVariables,
  ActivitiesByProcurementQueryData,
  ActivitiesByProcurementQueryVariables,
} from "../activity.type";

const baseActivity = {
  id: "act-1",
  entityId: "ent-1",
  entityType: "company",
  action: "create",
  description: "Created company",
  createdAt: "2026-01-01T00:00:00Z",
} as const;

describe("Activity interface", () => {
  it("shapes a valid Activity object", () => {
    const activity: Activity = {
      id: "act-1",
      entityId: "ent-1",
      entityType: "company",
      action: "create",
      description: "Created company",
      createdAt: "2026-01-01T00:00:00Z",
    };
    expect(activity.id).toBe("act-1");
    expect(activity.entityType).toBe("company");
  });

  it("allows optional procurementId", () => {
    const activity: Activity = {
      id: "act-2",
      entityId: "ent-2",
      entityType: "project",
      action: "update",
      description: "Updated project",
      procurementId: "proc-1",
      createdAt: "2026-01-02T00:00:00Z",
    };
    expect(activity.procurementId).toBe("proc-1");
  });

  it("allows procurementId to be null", () => {
    const activity: Activity = {
      id: "act-3",
      entityId: "ent-3",
      entityType: "procurement",
      action: "delete",
      description: "Deleted",
      procurementId: null,
      createdAt: "2026-01-03T00:00:00Z",
    };
    expect(activity.procurementId).toBeNull();
  });
});

describe("ListActivitiesQueryData", () => {
  it("shapes query data", () => {
    const data: ListActivitiesQueryData = {
      allActivities: [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "d", createdAt: "2026-01-01" },
      ],
    };
    expect(data.allActivities).toHaveLength(1);
  });
});

describe("ListActivitiesQueryVariables", () => {
  it("shapes query variables with optional fields", () => {
    const vars: ListActivitiesQueryVariables = { limit: 10, offset: 0 };
    expect(vars.limit).toBe(10);
    expect(vars.offset).toBe(0);
  });

  it("allows empty variables", () => {
    const vars: ListActivitiesQueryVariables = {};
    expect(vars.limit).toBeUndefined();
  });
});

describe("ActivityState interface", () => {
  it("shapes default state", () => {
    const state: ActivityState = {
      activities: [],
      selectedActivity: null,
      searchQuery: "",
      showModal: false,
      showDetailModal: false,
      meta: { loading: false, message: "", status: "idle" },
    };
    expect(state.meta.status).toBe("idle");
  });

  it("shapes loaded state", () => {
    const state: ActivityState = {
      activities: [{ id: "1", entityId: "e1", entityType: "company", action: "create", description: "d", createdAt: "2026-01-01" }],
      selectedActivity: null,
      searchQuery: "test",
      showModal: true,
      showDetailModal: false,
      meta: { loading: true, message: "Loading...", status: "loading" },
    };
    expect(state.meta.loading).toBe(true);
    expect(state.searchQuery).toBe("test");
  });
});

describe("Activity type-level checks", () => {
  it("expectTypeOf confirms Activity structure", () => {
    expectTypeOf<Activity>().toEqualTypeOf<{
      id: string;
      entityId: string;
      entityType: string;
      action: string;
      description: string;
      procurementId?: string | null;
      createdAt: string;
    }>();
  });

  it("requires createdAt (not undefined)", () => {
    const activity: Activity = { ...baseActivity, createdAt: "2026-01-01" };
    expect(activity.createdAt).toBe("2026-01-01");
  });

  it("allows procurementId as optional", () => {
    const without: Activity = { ...baseActivity };
    expect(without.procurementId).toBeUndefined();
    const withValue: Activity = { ...baseActivity, procurementId: "proc-1" };
    expect(withValue.procurementId).toBe("proc-1");
    const withNull: Activity = { ...baseActivity, procurementId: null };
    expect(withNull.procurementId).toBeNull();
  });

  it("allows procurementId to be omitted", () => {
    const activity: Activity = {
      id: "act-4",
      entityId: "ent-4",
      entityType: "ticket",
      action: "assign",
      description: "Assigned ticket",
      createdAt: "2026-01-04T00:00:00Z",
    };
    expect(activity.procurementId).toBeUndefined();
  });
});

describe("ActivitiesByEntityQueryData", () => {
  it("shapes query data", () => {
    const data: ActivitiesByEntityQueryData = {
      activities: [
        { id: "1", entityId: "e1", entityType: "company", action: "create", description: "d", createdAt: "2026-01-01" },
      ],
    };
    expect(data.activities).toHaveLength(1);
  });
});

describe("ActivitiesByEntityQueryVariables", () => {
  it("requires entityId and entityType", () => {
    const vars: ActivitiesByEntityQueryVariables = { entityId: "e1", entityType: "company" };
    expectTypeOf(vars.entityId).toBeString();
    expectTypeOf(vars.entityType).toBeString();
  });
});

describe("ActivitiesByProcurementQueryData", () => {
  it("shapes query data", () => {
    const data: ActivitiesByProcurementQueryData = {
      activitiesByProcurement: [
        { id: "1", entityId: "e1", entityType: "procurement", action: "update", description: "d", createdAt: "2026-01-01" },
      ],
    };
    expect(data.activitiesByProcurement).toHaveLength(1);
  });
});

describe("ActivitiesByProcurementQueryVariables", () => {
  it("requires procurementId", () => {
    const vars: ActivitiesByProcurementQueryVariables = { procurementId: "proc-1" };
    expect(vars.procurementId).toBe("proc-1");
  });
});

describe("all interface exports", () => {
  it("are importable and satisfy their shapes at runtime", () => {
    const activity: Activity = { ...baseActivity };

    const listData: ListActivitiesQueryData = { allActivities: [activity] };
    expect(listData.allActivities[0].id).toBe("act-1");

    const listVars: ListActivitiesQueryVariables = {};
    expect(listVars.limit).toBeUndefined();

    const byEntityData: ActivitiesByEntityQueryData = { activities: [activity] };
    expect(byEntityData.activities[0].id).toBe("act-1");

    const byEntityVars: ActivitiesByEntityQueryVariables = { entityId: "e1", entityType: "company" };
    expect(byEntityVars.entityId).toBe("e1");

    const byProcData: ActivitiesByProcurementQueryData = { activitiesByProcurement: [activity] };
    expect(byProcData.activitiesByProcurement[0].id).toBe("act-1");

    const byProcVars: ActivitiesByProcurementQueryVariables = { procurementId: "proc-1" };
    expect(byProcVars.procurementId).toBe("proc-1");

    const state: ActivityState = {
      activities: [activity],
      selectedActivity: null,
      searchQuery: "",
      showModal: false,
      showDetailModal: false,
      meta: { loading: false, message: "", status: "idle" },
    };
    expect(state.meta.status).toBe("idle");
  });
});

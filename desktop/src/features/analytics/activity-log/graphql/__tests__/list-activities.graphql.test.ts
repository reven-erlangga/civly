import { describe, it, expect } from "vitest";
import {
  LIST_ACTIVITIES_QUERY,
  ACTIVITIES_BY_ENTITY_QUERY,
  ACTIVITIES_BY_PROCUREMENT_QUERY,
} from "../list-activities.graphql";

describe("LIST_ACTIVITIES_QUERY", () => {
  const doc = LIST_ACTIVITIES_QUERY;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'AllActivities'", () => {
    expect(def.kind).toBe("OperationDefinition");
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("AllActivities");
      expect(def.operation).toBe("query");
    }
  });

  it("declares $limit: Int and $offset: Int variables", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      const varNames = vars.map((v) => v.variable.name.value);
      expect(varNames).toContain("limit");
      expect(varNames).toContain("offset");
    }
  });

  it("selects all 7 expected fields on allActivities", () => {
    if (def.kind === "OperationDefinition") {
      const selections = def.selectionSet.selections[0];
      expect(selections.kind).toBe("Field");
      if (selections.kind === "Field") {
        expect(selections.name.value).toBe("allActivities");
        const fields = selections.selectionSet?.selections.map((s) =>
          s.kind === "Field" ? s.name.value : null,
        );
        expect(fields).toEqual(
          expect.arrayContaining(["id", "entityId", "entityType", "action", "description", "procurementId", "createdAt"]),
        );
        expect(fields).toHaveLength(7);
      }
    }
  });
});

describe("ACTIVITIES_BY_ENTITY_QUERY", () => {
  const doc = ACTIVITIES_BY_ENTITY_QUERY;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'ActivitiesByEntity'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("ActivitiesByEntity");
      expect(def.operation).toBe("query");
    }
  });

  it("declares $entityId: UUID! and $entityType: String! variables", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(2);
      const entityIdVar = vars.find((v) => v.variable.name.value === "entityId");
      const entityTypeVar = vars.find((v) => v.variable.name.value === "entityType");
      expect(entityIdVar).toBeDefined();
      expect(entityTypeVar).toBeDefined();
      // Check types
      const idType = entityIdVar!.type;
      expect(idType.kind).toBe("NonNullType");
      if (idType.kind === "NonNullType") {
        expect(idType.type.kind).toBe("NamedType");
        if (idType.type.kind === "NamedType") {
          expect(idType.type.name.value).toBe("UUID");
        }
      }
      const typeType = entityTypeVar!.type;
      expect(typeType.kind).toBe("NonNullType");
      if (typeType.kind === "NonNullType") {
        expect(typeType.type.kind).toBe("NamedType");
        if (typeType.type.kind === "NamedType") {
          expect(typeType.type.name.value).toBe("String");
        }
      }
    }
  });

  it("selects all 7 expected fields on activities(entityId, entityType)", () => {
    if (def.kind === "OperationDefinition") {
      const selections = def.selectionSet.selections[0];
      expect(selections.kind).toBe("Field");
      if (selections.kind === "Field") {
        expect(selections.name.value).toBe("activities");
        const fields = selections.selectionSet?.selections.map((s) =>
          s.kind === "Field" ? s.name.value : null,
        );
        expect(fields).toEqual(
          expect.arrayContaining(["id", "entityId", "entityType", "action", "description", "procurementId", "createdAt"]),
        );
        expect(fields).toHaveLength(7);
      }
    }
  });
});

describe("ACTIVITIES_BY_PROCUREMENT_QUERY", () => {
  const doc = ACTIVITIES_BY_PROCUREMENT_QUERY;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'ActivitiesByProcurement'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("ActivitiesByProcurement");
      expect(def.operation).toBe("query");
    }
  });

  it("declares $procurementId: UUID! variable", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(1);
      const procVar = vars[0];
      expect(procVar.variable.name.value).toBe("procurementId");
      const type = procVar.type;
      expect(type.kind).toBe("NonNullType");
      if (type.kind === "NonNullType") {
        expect(type.type.kind).toBe("NamedType");
        if (type.type.kind === "NamedType") {
          expect(type.type.name.value).toBe("UUID");
        }
      }
    }
  });

  it("selects all 7 expected fields on activitiesByProcurement", () => {
    if (def.kind === "OperationDefinition") {
      const selections = def.selectionSet.selections[0];
      expect(selections.kind).toBe("Field");
      if (selections.kind === "Field") {
        expect(selections.name.value).toBe("activitiesByProcurement");
        const fields = selections.selectionSet?.selections.map((s) =>
          s.kind === "Field" ? s.name.value : null,
        );
        expect(fields).toEqual(
          expect.arrayContaining(["id", "entityId", "entityType", "action", "description", "procurementId", "createdAt"]),
        );
        expect(fields).toHaveLength(7);
      }
    }
  });
});

describe("raw source strings", () => {
  it("LIST_ACTIVITIES_QUERY source contains expected variables", () => {
    const body = LIST_ACTIVITIES_QUERY.loc?.source.body ?? "";
    expect(body).toContain("$limit: Int");
    expect(body).toContain("$offset: Int");
    expect(body).toContain("allActivities(limit: $limit, offset: $offset)");
  });

  it("ACTIVITIES_BY_ENTITY_QUERY source contains expected variables", () => {
    const body = ACTIVITIES_BY_ENTITY_QUERY.loc?.source.body ?? "";
    expect(body).toContain("$entityId: UUID!");
    expect(body).toContain("$entityType: String!");
    expect(body).toContain("activities(entityId: $entityId, entityType: $entityType)");
  });

  it("ACTIVITIES_BY_PROCUREMENT_QUERY source contains expected variables", () => {
    const body = ACTIVITIES_BY_PROCUREMENT_QUERY.loc?.source.body ?? "";
    expect(body).toContain("$procurementId: UUID!");
    expect(body).toContain("activitiesByProcurement(procurementId: $procurementId)");
  });

  it("all three documents select the same 7 fields", () => {
    const fieldList = ["id", "entityId", "entityType", "action", "description", "procurementId", "createdAt"];
    const bodies = [
      LIST_ACTIVITIES_QUERY.loc?.source.body ?? "",
      ACTIVITIES_BY_ENTITY_QUERY.loc?.source.body ?? "",
      ACTIVITIES_BY_PROCUREMENT_QUERY.loc?.source.body ?? "",
    ];
    for (const body of bodies) {
      for (const field of fieldList) {
        expect(body).toContain(field);
      }
    }
  });
});

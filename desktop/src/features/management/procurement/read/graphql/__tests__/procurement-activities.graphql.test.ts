import { describe, it, expect } from "vitest";
import { PROCUREMENT_ACTIVITIES_QUERY } from "../procurement-activities.graphql";

describe("PROCUREMENT_ACTIVITIES_QUERY", () => {
  const doc = PROCUREMENT_ACTIVITIES_QUERY;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'ProcurementActivities' and type 'query'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("ProcurementActivities");
      expect(def.operation).toBe("query");
    }
  });

  it("declares $procurementId: UUID! variable", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(1);
      const [v] = vars;
      expect(v.variable.name.value).toBe("procurementId");
      expect(v.type.kind).toBe("NonNullType");
      if (v.type.kind === "NonNullType") {
        expect(v.type.type.kind).toBe("NamedType");
        if (v.type.type.kind === "NamedType") {
          expect(v.type.type.name.value).toBe("UUID");
        }
      }
    }
  });

  it("selects 'procurementActivities' with expected fields", () => {
    if (def.kind === "OperationDefinition") {
      const field = def.selectionSet.selections[0];
      expect(field.kind).toBe("Field");
      if (field.kind === "Field") {
        expect(field.name.value).toBe("procurementActivities");
        const subfields = field.selectionSet?.selections
          .filter((s) => s.kind === "Field")
          .map((s) => (s as any).name.value);
        expect(subfields).toEqual(
          expect.arrayContaining(["id", "entityId", "entityType", "action", "description", "createdAt"]),
        );
      }
    }
  });

  it("source string matches expected query", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("query ProcurementActivities");
    expect(body).toContain("$procurementId: UUID!");
    expect(body).toContain("procurementActivities(procurementId: $procurementId)");
  });
});

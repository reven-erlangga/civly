import { describe, it, expect } from "vitest";
import { DELETE_PROCUREMENT_MILESTONE_MUTATION } from "../delete-procurement-milestone.graphql";

describe("DELETE_PROCUREMENT_MILESTONE_MUTATION", () => {
  const doc = DELETE_PROCUREMENT_MILESTONE_MUTATION;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'DeleteProcurementMilestone' and type 'mutation'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("DeleteProcurementMilestone");
      expect(def.operation).toBe("mutation");
    }
  });

  it("declares $id: UUID! variable", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(1);
      const [v] = vars;
      expect(v.variable.name.value).toBe("id");
      expect(v.type.kind).toBe("NonNullType");
    }
  });

  it("selects 'deleteProcurementMilestone' (scalar return)", () => {
    if (def.kind === "OperationDefinition") {
      const fields = def.selectionSet.selections;
      expect(fields).toHaveLength(1);
      expect((fields[0] as any).name.value).toBe("deleteProcurementMilestone");
    }
  });

  it("source string matches expected mutation", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("mutation DeleteProcurementMilestone");
    expect(body).toContain("$id: UUID!");
    expect(body).toContain("deleteProcurementMilestone(id: $id)");
  });
});

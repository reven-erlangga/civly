import { describe, it, expect } from "vitest";
import { UPDATE_PROCUREMENT_MILESTONE_MUTATION } from "../update-procurement-milestone.graphql";

describe("UPDATE_PROCUREMENT_MILESTONE_MUTATION", () => {
  const doc = UPDATE_PROCUREMENT_MILESTONE_MUTATION;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'UpdateProcurementMilestone' and type 'mutation'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("UpdateProcurementMilestone");
      expect(def.operation).toBe("mutation");
    }
  });

  it("declares $id: UUID! and $input: UpdateProcurementMilestoneInput! variables", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(2);
      const varNames = vars.map((v) => v.variable.name.value);
      expect(varNames).toContain("id");
      expect(varNames).toContain("input");
    }
  });

  it("selects 'updateProcurementMilestone' with expected subfields", () => {
    if (def.kind === "OperationDefinition") {
      const field = def.selectionSet.selections[0];
      expect(field.kind).toBe("Field");
      if (field.kind === "Field") {
        expect(field.name.value).toBe("updateProcurementMilestone");
        const subfields = field.selectionSet?.selections
          .filter((s) => s.kind === "Field")
          .map((s) => (s as any).name.value);
        expect(subfields).toEqual(
          expect.arrayContaining(["id", "procurementId", "name", "description", "targetDate", "actualDate", "progress", "status", "updatedAt"]),
        );
      }
    }
  });

  it("source string matches expected mutation", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("mutation UpdateProcurementMilestone");
    expect(body).toContain("$id: UUID!");
    expect(body).toContain("updateProcurementMilestone(id: $id");
  });
});

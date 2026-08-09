import { describe, it, expect } from "vitest";
import { ADD_PROCUREMENT_MILESTONE_MUTATION } from "../add-procurement-milestone.graphql";

describe("ADD_PROCUREMENT_MILESTONE_MUTATION", () => {
  const doc = ADD_PROCUREMENT_MILESTONE_MUTATION;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'AddProcurementMilestone' and type 'mutation'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("AddProcurementMilestone");
      expect(def.operation).toBe("mutation");
    }
  });

  it("declares $procurementId: UUID! and $input: CreateProcurementMilestoneInput! variables", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(2);
      const varNames = vars.map((v) => v.variable.name.value);
      expect(varNames).toContain("procurementId");
      expect(varNames).toContain("input");
    }
  });

  it("selects 'addProcurementMilestone' with expected subfields", () => {
    if (def.kind === "OperationDefinition") {
      const field = def.selectionSet.selections[0];
      expect(field.kind).toBe("Field");
      if (field.kind === "Field") {
        expect(field.name.value).toBe("addProcurementMilestone");
        const subfields = field.selectionSet?.selections
          .filter((s) => s.kind === "Field")
          .map((s) => (s as any).name.value);
        expect(subfields).toEqual(
          expect.arrayContaining(["id", "procurementId", "name", "description", "targetDate", "actualDate", "progress", "status", "createdAt", "updatedAt"]),
        );
      }
    }
  });

  it("source string matches expected mutation", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("mutation AddProcurementMilestone");
    expect(body).toContain("$procurementId: UUID!");
    expect(body).toContain("addProcurementMilestone(procurementId: $procurementId");
    expect(body).toContain("input: $input");
  });
});

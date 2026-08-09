import { describe, it, expect } from "vitest";
import { UPDATE_PROCUREMENT_MUTATION } from "../update-procurement.graphql";

describe("UPDATE_PROCUREMENT_MUTATION", () => {
  const doc = UPDATE_PROCUREMENT_MUTATION;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'UpdateProcurement' and type 'mutation'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("UpdateProcurement");
      expect(def.operation).toBe("mutation");
    }
  });

  it("declares $id: UUID! and $input: UpdateProcurementInput! variables", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(2);
      const varNames = vars.map((v) => v.variable.name.value);
      expect(varNames).toContain("id");
      expect(varNames).toContain("input");
    }
  });

  it("selects 'updateProcurement' field", () => {
    if (def.kind === "OperationDefinition") {
      const field = def.selectionSet.selections[0];
      expect(field.kind).toBe("Field");
      if (field.kind === "Field") {
        expect(field.name.value).toBe("updateProcurement");
      }
    }
  });

  it("source string matches expected mutation", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("mutation UpdateProcurement");
    expect(body).toContain("$id: UUID!");
    expect(body).toContain("$input: UpdateProcurementInput!");
    expect(body).toContain("updateProcurement(id: $id, input: $input)");
  });
});

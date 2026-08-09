import { describe, it, expect } from "vitest";
import { CREATE_PROCUREMENT_MUTATION } from "../create-procurement.graphql";

describe("CREATE_PROCUREMENT_MUTATION", () => {
  const doc = CREATE_PROCUREMENT_MUTATION;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'CreateProcurement' and type 'mutation'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("CreateProcurement");
      expect(def.operation).toBe("mutation");
    }
  });

  it("declares $input: CreateProcurementInput! variable", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(1);
      const [v] = vars;
      expect(v.variable.name.value).toBe("input");
      expect(v.type.kind).toBe("NonNullType");
    }
  });

  it("selects 'createProcurement' field", () => {
    if (def.kind === "OperationDefinition") {
      const field = def.selectionSet.selections[0];
      expect(field.kind).toBe("Field");
      if (field.kind === "Field") {
        expect(field.name.value).toBe("createProcurement");
      }
    }
  });

  it("source string matches expected mutation", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("mutation CreateProcurement");
    expect(body).toContain("$input: CreateProcurementInput!");
    expect(body).toContain("createProcurement(input: $input)");
  });
});

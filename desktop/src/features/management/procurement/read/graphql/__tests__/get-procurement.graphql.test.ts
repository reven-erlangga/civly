import { describe, it, expect } from "vitest";
import { GET_PROCUREMENT_QUERY } from "../get-procurement.graphql";

describe("GET_PROCUREMENT_QUERY", () => {
  const doc = GET_PROCUREMENT_QUERY;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'ProcurementDetail' and type 'query'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("ProcurementDetail");
      expect(def.operation).toBe("query");
    }
  });

  it("declares $id: UUID! variable", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(1);
      const [v] = vars;
      expect(v.variable.name.value).toBe("id");
      expect(v.type.kind).toBe("NonNullType");
      if (v.type.kind === "NonNullType") {
        expect(v.type.type.kind).toBe("NamedType");
        if (v.type.type.kind === "NamedType") {
          expect(v.type.type.name.value).toBe("UUID");
        }
      }
    }
  });

  it("selects 'procurementDetail' with expected subfields", () => {
    if (def.kind === "OperationDefinition") {
      const field = def.selectionSet.selections[0];
      expect(field.kind).toBe("Field");
      if (field.kind === "Field") {
        expect(field.name.value).toBe("procurementDetail");
        const subfields = field.selectionSet?.selections
          .filter((s) => s.kind === "Field")
          .map((s) => (s as any).name.value);
        expect(subfields).toEqual(
          expect.arrayContaining(["id", "code", "name", "budget", "status", "priority", "officer", "client"]),
        );
      }
    }
  });

  it("source string contains expected operation", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("$id: UUID!");
    expect(body).toContain("procurementDetail(id: $id)");
  });
});

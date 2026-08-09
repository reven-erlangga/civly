import { describe, it, expect } from "vitest";
import { LIST_PROCUREMENTS_QUERY } from "../list-procurements.graphql";

describe("LIST_PROCUREMENTS_QUERY", () => {
  const doc = LIST_PROCUREMENTS_QUERY;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'Procurements' and type 'query'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("Procurements");
      expect(def.operation).toBe("query");
    }
  });

  it("has no variables", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.variableDefinitions ?? []).toHaveLength(0);
    }
  });

  it("selects the 'procurements' field with expected subfields", () => {
    if (def.kind === "OperationDefinition") {
      const field = def.selectionSet.selections[0];
      expect(field.kind).toBe("Field");
      if (field.kind === "Field") {
        expect(field.name.value).toBe("procurements");
        const subfields = field.selectionSet?.selections
          .filter((s) => s.kind === "Field")
          .map((s) => (s as any).name.value);
        expect(subfields).toEqual(
          expect.arrayContaining(["id", "code", "name", "description", "budget", "deadline", "status", "priority", "officerId", "officer", "clientId", "client", "notes", "createdAt", "updatedAt"]),
        );
      }
    }
  });

  it("source string contains expected operation", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("query Procurements");
    expect(body).toContain("procurements");
  });
});

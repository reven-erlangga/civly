import { describe, it, expect } from "vitest";
import { CREATE_OFFICER_MUTATION } from "../create-officer.graphql";

describe("CREATE_OFFICER_MUTATION", () => {
  const doc = CREATE_OFFICER_MUTATION;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'CreateOfficer' and type 'mutation'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("CreateOfficer");
      expect(def.operation).toBe("mutation");
    }
  });

  it("declares $input: CreateOfficerInput! variable", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(1);
      const [v] = vars;
      expect(v.variable.name.value).toBe("input");
      expect(v.type.kind).toBe("NonNullType");
    }
  });

  it("selects 'createOfficer' with expected subfields", () => {
    if (def.kind === "OperationDefinition") {
      const field = def.selectionSet.selections[0];
      expect(field.kind).toBe("Field");
      if (field.kind === "Field") {
        expect(field.name.value).toBe("createOfficer");
        const subfields = field.selectionSet?.selections
          .filter((s) => s.kind === "Field")
          .map((s) => (s as any).name.value);
        expect(subfields).toEqual(
          expect.arrayContaining(["id", "name", "title", "email", "phone"]),
        );
      }
    }
  });

  it("source string matches expected mutation", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("mutation CreateOfficer");
    expect(body).toContain("$input: CreateOfficerInput!");
    expect(body).toContain("createOfficer(input: $input)");
  });
});

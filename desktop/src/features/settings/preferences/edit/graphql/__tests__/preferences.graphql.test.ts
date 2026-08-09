import { describe, it, expect } from "vitest";
import {
  GET_PREFERENCES_QUERY,
  UPDATE_PREFERENCES_MUTATION,
} from "../preferences.graphql";

describe("GET_PREFERENCES_QUERY", () => {
  const doc = GET_PREFERENCES_QUERY;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'GetPreferences'", () => {
    expect(def.kind).toBe("OperationDefinition");
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("GetPreferences");
      expect(def.operation).toBe("query");
    }
  });

  it("selects all 4 expected fields on preferences", () => {
    if (def.kind === "OperationDefinition") {
      const selections = def.selectionSet.selections[0];
      expect(selections.kind).toBe("Field");
      if (selections.kind === "Field") {
        expect(selections.name.value).toBe("preferences");
        const fields = selections.selectionSet?.selections.map((s) =>
          s.kind === "Field" ? s.name.value : null,
        );
        expect(fields).toEqual(
          expect.arrayContaining(["language", "theme", "fontSize", "notifications"]),
        );
        expect(fields).toHaveLength(4);
      }
    }
  });
});

describe("UPDATE_PREFERENCES_MUTATION", () => {
  const doc = UPDATE_PREFERENCES_MUTATION;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'UpdatePreferences'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("UpdatePreferences");
      expect(def.operation).toBe("mutation");
    }
  });

  it("declares $input: UpdatePreferencesInput! variable", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(1);
      const inputVar = vars[0];
      expect(inputVar.variable.name.value).toBe("input");
      const type = inputVar.type;
      expect(type.kind).toBe("NonNullType");
      if (type.kind === "NonNullType") {
        expect(type.type.kind).toBe("NamedType");
        if (type.type.kind === "NamedType") {
          expect(type.type.name.value).toBe("UpdatePreferencesInput");
        }
      }
    }
  });

  it("selects all 4 expected fields on updatePreferences", () => {
    if (def.kind === "OperationDefinition") {
      const selections = def.selectionSet.selections[0];
      expect(selections.kind).toBe("Field");
      if (selections.kind === "Field") {
        expect(selections.name.value).toBe("updatePreferences");
        const fields = selections.selectionSet?.selections.map((s) =>
          s.kind === "Field" ? s.name.value : null,
        );
        expect(fields).toEqual(
          expect.arrayContaining(["language", "theme", "fontSize", "notifications"]),
        );
        expect(fields).toHaveLength(4);
      }
    }
  });
});

describe("raw source strings", () => {
  it("GET_PREFERENCES_QUERY source contains expected field names", () => {
    const body = GET_PREFERENCES_QUERY.loc?.source.body ?? "";
    expect(body).toContain("language");
    expect(body).toContain("theme");
    expect(body).toContain("fontSize");
    expect(body).toContain("notifications");
  });

  it("UPDATE_PREFERENCES_MUTATION source contains $input variable", () => {
    const body = UPDATE_PREFERENCES_MUTATION.loc?.source.body ?? "";
    expect(body).toContain("$input: UpdatePreferencesInput!");
    expect(body).toContain("updatePreferences(input: $input)");
  });

  it("both documents select the same 4 fields", () => {
    const fieldList = ["language", "theme", "fontSize", "notifications"];
    const bodies = [
      GET_PREFERENCES_QUERY.loc?.source.body ?? "",
      UPDATE_PREFERENCES_MUTATION.loc?.source.body ?? "",
    ];
    for (const body of bodies) {
      for (const field of fieldList) {
        expect(body).toContain(field);
      }
    }
  });
});

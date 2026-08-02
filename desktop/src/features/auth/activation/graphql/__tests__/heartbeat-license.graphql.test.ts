import { describe, it, expect } from "vitest";
import { HEARTBEAT_LICENSE_MUTATION } from "../heartbeat-license.graphql";

describe("HEARTBEAT_LICENSE_MUTATION", () => {
  it("is a gql tagged template literal (DocumentNode)", () => {
    expect(HEARTBEAT_LICENSE_MUTATION).toBeDefined();
    expect(HEARTBEAT_LICENSE_MUTATION.kind).toBe("Document");
    expect(HEARTBEAT_LICENSE_MUTATION.definitions).toBeDefined();
    expect(Array.isArray(HEARTBEAT_LICENSE_MUTATION.definitions)).toBe(true);
    expect(HEARTBEAT_LICENSE_MUTATION.definitions.length).toBe(1);
  });

  it("defines a mutation named HeartbeatLicense", () => {
    const [def] = HEARTBEAT_LICENSE_MUTATION.definitions as any[];
    expect(def.kind).toBe("OperationDefinition");
    expect(def.operation).toBe("mutation");
    expect(def.name?.value).toBe("HeartbeatLicense");
  });

  it("accepts a $code: String! variable", () => {
    const [def] = HEARTBEAT_LICENSE_MUTATION.definitions as any[];
    expect(def.variableDefinitions).toHaveLength(1);
    const [varDef] = def.variableDefinitions;
    expect(varDef.variable.name.value).toBe("code");
    expect(varDef.type.kind).toBe("NonNullType");
    expect(varDef.type.type.kind).toBe("NamedType");
    expect(varDef.type.type.name.value).toBe("String");
  });

  it("queries heartbeatLicense with status and errorCode fields", () => {
    const [def] = HEARTBEAT_LICENSE_MUTATION.definitions as any[];
    const selections = def.selectionSet.selections;
    expect(selections).toHaveLength(1);
    const [field] = selections;
    expect(field.name.value).toBe("heartbeatLicense");
    expect(field.selectionSet.selections).toHaveLength(2);
    const fieldNames = field.selectionSet.selections.map(
      (s: any) => s.name.value,
    );
    expect(fieldNames).toContain("status");
    expect(fieldNames).toContain("errorCode");
  });
});

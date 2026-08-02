import { describe, it, expect } from "vitest";
import { VALIDATE_ACTIVATION_MUTATION } from "../validate-activation.graphql";

describe("VALIDATE_ACTIVATION_MUTATION", () => {
  it("is a plain string (not a gql DocumentNode)", () => {
    expect(typeof VALIDATE_ACTIVATION_MUTATION).toBe("string");
    expect(VALIDATE_ACTIVATION_MUTATION.startsWith("`")).toBe(false);
    expect(VALIDATE_ACTIVATION_MUTATION.endsWith("`")).toBe(false);
  });

  it("contains mutation keyword", () => {
    expect(VALIDATE_ACTIVATION_MUTATION).toContain("mutation");
  });

  it("has operation name 'ValidateActivation'", () => {
    expect(VALIDATE_ACTIVATION_MUTATION).toContain("mutation ValidateActivation");
  });

  it("declares $licenseKey: String! variable", () => {
    expect(VALIDATE_ACTIVATION_MUTATION).toContain("$licenseKey: String!");
  });

  it("calls validateActivation with licenseKey argument", () => {
    expect(VALIDATE_ACTIVATION_MUTATION).toContain("validateActivation(licenseKey: $licenseKey)");
  });

  it("selects isValid field", () => {
    expect(VALIDATE_ACTIVATION_MUTATION).toContain("isValid");
  });

  it("selects message field", () => {
    expect(VALIDATE_ACTIVATION_MUTATION).toContain("message");
  });

  it("selects activatedAt field", () => {
    expect(VALIDATE_ACTIVATION_MUTATION).toContain("activatedAt");
  });

  it("matches the full mutation structure", () => {
    const trimmed = VALIDATE_ACTIVATION_MUTATION.trim();
    expect(trimmed).toBe(`mutation ValidateActivation(\$licenseKey: String!) {
        validateActivation(licenseKey: \$licenseKey) {
            isValid
            message
            activatedAt
        }
    }`);
  });

  it("does NOT have a DocumentNode structure (no definitions)", () => {
    expect((VALIDATE_ACTIVATION_MUTATION as any).definitions).toBeUndefined();
  });

  it("does NOT have a loc property (not a gql AST node)", () => {
    expect((VALIDATE_ACTIVATION_MUTATION as any).loc).toBeUndefined();
  });
});

import { describe, it, expect } from "vitest";
import { companyFormSchema } from "./company.schema";

describe("companyFormSchema", () => {
  it("rejects empty name", () => {
    const result = companyFormSchema.safeParse({ name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects name with only 1 character", () => {
    const result = companyFormSchema.safeParse({ name: "A" });
    expect(result.success).toBe(false);
  });

  it("accepts valid minimal input", () => {
    const result = companyFormSchema.safeParse({ name: "PT Maju Jaya" });
    expect(result.success).toBe(true);
  });

  it("accepts optional fields as undefined", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      code: undefined,
      fullAddress: undefined,
      email: undefined,
      phone: undefined,
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email format", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("accepts valid email", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      email: "test@example.com",
    });
    expect(result.success).toBe(true);
  });

  it("rejects phone with letters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      phone: "abc123",
    });
    expect(result.success).toBe(false);
  });

  it("accepts phone with proper format", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      phone: "+62-812-3456-7890",
    });
    expect(result.success).toBe(true);
  });

  it("rejects code longer than 20 chars", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      code: "A".repeat(21),
    });
    expect(result.success).toBe(false);
  });

  it("accepts valid website", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      website: "https://example.com",
    });
    expect(result.success).toBe(true);
  });

  it("prepends https:// to bare website domains", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      website: "example.com",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.website).toBe("https://example.com");
    }
  });

  it("rejects invalid website", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      website: "just text",
    });
    expect(result.success).toBe(false);
  });

  it("accepts empty string for optional fields", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fullAddress: "",
      email: "",
      phone: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects name exceeding 150 characters", () => {
    const result = companyFormSchema.safeParse({ name: "A".repeat(151) });
    expect(result.success).toBe(false);
  });

  it("rejects address exceeding 500 characters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fullAddress: "A".repeat(501),
    });
    expect(result.success).toBe(false);
  });

  it("accepts fax with valid format", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fax: "+62-21-12345678",
    });
    expect(result.success).toBe(true);
  });

  it("infers proper CompanyFormValues type", () => {
    const data = { name: "PT Example" };
    const result = companyFormSchema.safeParse(data);
    expect(result.success).toBe(true);
  });
});

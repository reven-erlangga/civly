import { describe, it, expect } from "vitest";
import { companyFormSchema, type CompanyFormValues } from "./company.schema";

describe("companyFormSchema", () => {
  // ── Name ────────────────────────────────────────────────────
  it("rejects empty name", () => {
    const result = companyFormSchema.safeParse({ name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects name with only 1 character", () => {
    const result = companyFormSchema.safeParse({ name: "A" });
    expect(result.success).toBe(false);
  });

  it("accepts name with exactly 2 characters", () => {
    const result = companyFormSchema.safeParse({ name: "PT" });
    expect(result.success).toBe(true);
  });

  it("rejects name exceeding 150 characters", () => {
    const result = companyFormSchema.safeParse({ name: "A".repeat(151) });
    expect(result.success).toBe(false);
  });

  it("accepts name with exactly 150 characters", () => {
    const result = companyFormSchema.safeParse({ name: "A".repeat(150) });
    expect(result.success).toBe(true);
  });

  // ── Email ───────────────────────────────────────────────────
  it("rejects invalid email format", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("rejects email missing domain", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      email: "user@",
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

  it("accepts email with subdomain", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      email: "user@sub.example.co.id",
    });
    expect(result.success).toBe(true);
  });

  // ── Phone ───────────────────────────────────────────────────
  it("rejects phone with letters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      phone: "abc123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects phone with special chars not in allowed set", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      phone: "123@456",
    });
    expect(result.success).toBe(false);
  });

  it("accepts phone with digits, spaces, +, -, and parentheses", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      phone: "+62-812 3456 (7890)",
    });
    expect(result.success).toBe(true);
  });

  it("accepts phone with only digits", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      phone: "081234567890",
    });
    expect(result.success).toBe(true);
  });

  it("rejects phone exceeding 30 characters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      phone: "+".repeat(31),
    });
    expect(result.success).toBe(false);
  });

  // ── Website ─────────────────────────────────────────────────
  it("accepts valid https website", () => {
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

  it("does not double-prepend https:// when already present", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      website: "https://example.com",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.website).toBe("https://example.com");
    }
  });

  it("preserves http:// without overwriting", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      website: "http://example.com",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.website).toBe("http://example.com");
    }
  });

  it("rejects invalid website string", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      website: "just text",
    });
    expect(result.success).toBe(false);
  });

  // ── Address ─────────────────────────────────────────────────
  it("rejects address exceeding 500 characters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fullAddress: "A".repeat(501),
    });
    expect(result.success).toBe(false);
  });

  it("accepts address with exactly 500 characters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fullAddress: "A".repeat(500),
    });
    expect(result.success).toBe(true);
  });

  it("rejects address shorter than 5 characters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fullAddress: "Addr",
    });
    expect(result.success).toBe(false);
  });

  it("accepts valid address", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fullAddress: "Jl. Sudirman No. 1, Jakarta Pusat",
    });
    expect(result.success).toBe(true);
  });

  // ── Fax (same regex as phone) ──────────────────────────────
  it("rejects fax with letters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fax: "abc123",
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

  it("rejects fax exceeding 30 characters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fax: "+".repeat(31),
    });
    expect(result.success).toBe(false);
  });

  // ── Code ────────────────────────────────────────────────────
  it("rejects code longer than 20 characters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      code: "A".repeat(21),
    });
    expect(result.success).toBe(false);
  });

  it("accepts code with exactly 20 characters", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      code: "A".repeat(20),
    });
    expect(result.success).toBe(true);
  });

  it("accepts empty string for code", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      code: "",
    });
    expect(result.success).toBe(true);
  });

  // ── Optional field behavior ─────────────────────────────────
  it("accepts optional fields as undefined", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      code: undefined,
      fullAddress: undefined,
      email: undefined,
      phone: undefined,
      fax: undefined,
      website: undefined,
    });
    expect(result.success).toBe(true);
  });

  it("accepts empty string for optional fields", () => {
    const result = companyFormSchema.safeParse({
      name: "Test Corp",
      fullAddress: "",
      email: "",
      phone: "",
      fax: "",
      website: "",
      code: "",
    });
    expect(result.success).toBe(true);
  });

  it("accepts absent optional fields", () => {
    const result = companyFormSchema.safeParse({ name: "Test Corp" });
    expect(result.success).toBe(true);
  });

  // ── Type inference ──────────────────────────────────────────
  it("infers proper CompanyFormValues type", () => {
    const data: CompanyFormValues = { name: "PT Example" };
    const result = companyFormSchema.safeParse(data);
    expect(result.success).toBe(true);
  });

  it("CompanyFormValues is assignable to expected shape", () => {
    // Compile-time check that the inferred type covers all fields
    const form: CompanyFormValues = {
      name: "PT Maju Jaya",
      code: "MJ001",
      fullAddress: "Jl. Merdeka No. 10",
      email: "info@majujaya.com",
      phone: "+62-21-12345678",
      fax: "+62-21-87654321",
      website: "https://majujaya.com",
    };
    expect(form.name).toBe("PT Maju Jaya");
    expect(form.code).toBe("MJ001");
  });
});

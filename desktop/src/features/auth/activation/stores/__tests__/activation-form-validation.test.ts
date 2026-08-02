import { describe, it, expect } from "vitest";
import {
  KEY_LENGTH,
  createEmptyKeys,
  sanitizeChar,
  sanitizeText,
  validateLicenseKey,
} from "../activation-form-validation.stores";

describe("sanitizeChar", () => {
  it("should uppercase lowercase letters", () => {
    expect(sanitizeChar("a")).toBe("A");
    expect(sanitizeChar("z")).toBe("Z");
  });

  it("should remove non-alphanumeric characters", () => {
    expect(sanitizeChar("-")).toBe("");
    expect(sanitizeChar(" ")).toBe("");
    expect(sanitizeChar("!")).toBe("");
    expect(sanitizeChar("@")).toBe("");
  });

  it("should keep uppercase letters and numbers", () => {
    expect(sanitizeChar("A")).toBe("A");
    expect(sanitizeChar("Z")).toBe("Z");
    expect(sanitizeChar("0")).toBe("0");
    expect(sanitizeChar("9")).toBe("9");
  });

  it("should only return the last character", () => {
    expect(sanitizeChar("AB")).toBe("B");
    expect(sanitizeChar("12")).toBe("2");
  });

  it("should handle empty string", () => {
    expect(sanitizeChar("")).toBe("");
  });
});

describe("sanitizeText", () => {
  it("should uppercase and strip non-alphanumeric characters", () => {
    expect(sanitizeText("abc-def")).toBe("ABCDEF");
    expect(sanitizeText("hello world")).toBe("HELLOWORLD");
    expect(sanitizeText("a1b2-c3d4")).toBe("A1B2C3D4");
  });

  it("should truncate to KEY_LENGTH (16)", () => {
    const longInput = "A".repeat(32);
    expect(sanitizeText(longInput).length).toBe(KEY_LENGTH);
  });

  it("should preserve valid characters", () => {
    expect(sanitizeText("ABCD1234EFGH5678")).toBe("ABCD1234EFGH5678");
  });

  it("should handle empty string", () => {
    expect(sanitizeText("")).toBe("");
  });

  it("should respect custom maxLength", () => {
    expect(sanitizeText("ABCDEFGHIJ", 5)).toBe("ABCDE");
  });
});

describe("createEmptyKeys", () => {
  it("should create an array of empty strings with KEY_LENGTH length", () => {
    const keys = createEmptyKeys();
    expect(keys).toHaveLength(KEY_LENGTH);
    keys.forEach((k) => expect(k).toBe(""));
  });
});

describe("validateLicenseKey", () => {
  it("should return null for a valid 16-character key", () => {
    expect(validateLicenseKey("ABCD1234EFGH5678")).toBeNull();
  });

  it("should return error for keys shorter than 16 characters", () => {
    const error = validateLicenseKey("ABC");
    expect(error).not.toBeNull();
    expect(error).toContain("16 karakter");
  });

  it("should return error for empty string", () => {
    const error = validateLicenseKey("");
    expect(error).not.toBeNull();
    expect(error).toContain("16 karakter");
  });

  it("should return error for keys with invalid characters", () => {
    // 16 chars but with dashes -> Zod checks length first (19 chars), so expect length error
    const error = validateLicenseKey("ABCD-1234-EFGH-5678");
    expect(error).not.toBeNull();
    expect(error).toContain("16 karakter");
  });

  it("should return error for lowercase letters", () => {
    const error = validateLicenseKey("abcd1234efgh5678");
    expect(error).not.toBeNull();
    expect(error).toContain("hanya boleh berisi");
  });

  it("should return error for keys with special characters at 16 length", () => {
    // Exactly 16 chars but contains * which fails regex
    const error = validateLicenseKey("ABCD1234EFGH567*");
    expect(error).not.toBeNull();
    expect(error).toContain("hanya boleh berisi");
  });

  it("should return error for keys that are too long", () => {
    const error = validateLicenseKey("ABCD1234EFGH5678EXTRA");
    expect(error).not.toBeNull();
  });
});

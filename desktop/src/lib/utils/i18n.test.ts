import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";

// Stub localStorage before importing module under test
// vitest 4 handles hoisting of vi.stubGlobal
if (typeof localStorage === "undefined") {
  vi.stubGlobal("localStorage", {
    getItem: vi.fn(() => "id"),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  });
}

import { setLanguage, t } from "./i18n";

describe("i18n", () => {
  // English dict is lazy-loaded; preload once so later sync setLanguage("en")
  // calls take effect immediately.
  beforeAll(async () => {
    await setLanguage("en");
    await setLanguage("id");
  });

  beforeEach(() => {
    setLanguage("id");
  });

  it("translates known key to Indonesian", () => {
    expect(t("sidebar.dashboard")).toBe("Dasbor");
  });

  it("translates known key to English", () => {
    setLanguage("en");
    expect(t("sidebar.dashboard")).toBe("Dashboard");
  });

  it("returns key itself for unknown key", () => {
    expect(t("some.nonexistent.key")).toBe("some.nonexistent.key");
  });

  it("switches language dynamically", () => {
    expect(t("common.save")).toBe("Simpan");
    setLanguage("en");
    expect(t("common.save")).toBe("Save");
    setLanguage("id");
    expect(t("common.save")).toBe("Simpan");
  });

  it("handles empty and whitespace keys", () => {
    expect(t("")).toBe("");
    expect(t(" ")).toBe(" ");
  });

  it("defaults to Indonesian", () => {
    expect(t("common.cancel")).toBe("Batal");
  });

  it("translates all sidebar keys", () => {
    const keys = ["sidebar.dashboard", "sidebar.company", "sidebar.documents", "sidebar.projects"];
    for (const key of keys) {
      expect(t(key)).not.toBe(key);
    }
  });

  it("translates all common keys", () => {
    const keys = ["common.save", "common.cancel", "common.delete", "common.edit", "common.loading", "common.error", "common.success", "common.close", "common.back", "common.confirm"];
    for (const key of keys) {
      expect(t(key)).not.toBe(key);
    }
  });

  describe("parameter interpolation", () => {
    it("replaces {{param}} in fallback text when key not found", () => {
      const result = t("Hello {{name}}", { name: "World" });
      expect(result).toBe("Hello World");
    });

    it("replaces multiple params in fallback text", () => {
      const result = t("{{greeting}} {{name}}!", { greeting: "Hi", name: "Budi" });
      expect(result).toBe("Hi Budi!");
    });

    it("replaces params at start, middle, and end of text", () => {
      const result = t("{{a}}X{{b}}Y{{c}}", { a: "1", b: "2", c: "3" });
      expect(result).toBe("1X2Y3");
    });

    it("leaves unmatched {{placeholders}} when params are missing", () => {
      const result = t("Hello {{name}}", {});
      expect(result).toBe("Hello {{name}}");
    });

    it("leaves unmatched {{placeholders}} when params object contains unrelated keys", () => {
      const result = t("Hello {{name}}", { unused: "value" });
      expect(result).toBe("Hello {{name}}");
    });

    it("handles empty params object", () => {
      const result = t("common.save", {});
      expect(result).toBe("Simpan");
    });

    it("handles undefined params", () => {
      const result = t("common.save");
      expect(result).toBe("Simpan");
    });

    it("handles params with no interpolation in key by returning the raw translation", () => {
      const result = t("sidebar.dashboard", { name: "Budi" });
      expect(result).toBe("Dasbor");
    });

    it("replaces multiple non-existent placeholders without error", () => {
      const result = t("common.save", { name: "Budi", count: "5" });
      // No matching placeholders, just returns the translation unchanged
      expect(result).toBe("Simpan");
    });

    it("replaces param value containing special characters", () => {
      const result = t("Welcome {{user}}", { user: "PT. Maju & Jaya <Co>" });
      expect(result).toBe("Welcome PT. Maju & Jaya <Co>");
    });

    it("replaces param with numeric string value", () => {
      const result = t("Count: {{n}}", { n: "42" });
      expect(result).toBe("Count: 42");
    });

    it("replaces param with empty string value", () => {
      const result = t("Hello {{name}}!", { name: "" });
      expect(result).toBe("Hello !");
    });

    it("replaces the same param only on first occurrence (String.replace default)", () => {
      const result = t("{{x}} + {{x}} = 2{{x}}", { x: "1" });
      // String.replace() with string argument only replaces first occurrence
      expect(result).toBe("1 + {{x}} = 2{{x}}");
    });

    it("does not replace partial matches without braces", () => {
      const result = t("name is {{name}}", { name: "Alice" });
      // The first "name" is literal text, "{{name}}" is the placeholder
      expect(result).toBe("name is Alice");
    });
  });

  describe("edge cases", () => {
    it("handles missing locale gracefully (returns key)", () => {
      setLanguage("fr" as any);
      expect(t("common.save")).toBe("common.save");
    });

    it("handles undefined locale gracefully", () => {
      setLanguage(undefined as any);
      expect(t("common.save")).toBe("common.save");
    });

    it("handles null locale gracefully", () => {
      setLanguage(null as any);
      expect(t("sidebar.dashboard")).toBe("sidebar.dashboard");
    });

    it("handles empty string locale", () => {
      setLanguage("" as any);
      expect(t("common.save")).toBe("common.save");
    });

    it("handles numeric locale", () => {
      setLanguage("123" as any);
      expect(t("common.save")).toBe("common.save");
    });

    it("setLanguage updates the t function", () => {
      setLanguage("en");
      expect(t("common.save")).toBe("Save");
      setLanguage("id");
      expect(t("common.save")).toBe("Simpan");
    });
  });
});

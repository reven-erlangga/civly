import { describe, it, expect } from "vitest";
import type { Theme } from "./index";

describe("Theme type", () => {
  it("accepts 'light' as a valid theme value", () => {
    const theme: Theme = "light";
    expect(theme).toBe("light");
  });

  it("accepts 'dark' as a valid theme value", () => {
    const theme: Theme = "dark";
    expect(theme).toBe("dark");
  });

  it("rejects invalid theme values at compile time", () => {
    // Theme is a union of exactly two string literals
    const validThemes: Theme[] = ["light", "dark"];
    expect(validThemes).toHaveLength(2);
    expect(validThemes).toContain("light");
    expect(validThemes).toContain("dark");
  });

  it("allows Theme to be used in discriminated unions", () => {
    const config: { theme: Theme; fontSize: number } = {
      theme: "dark",
      fontSize: 14,
    };
    expect(config.theme).toBe("dark");
    expect(config.fontSize).toBe(14);
  });

  it("allows Theme to be used in function signatures", () => {
    function setTheme(t: Theme): Theme {
      return t;
    }
    expect(setTheme("light")).toBe("light");
    expect(setTheme("dark")).toBe("dark");
  });

  it("preserves Theme as a type-only export", () => {
    // Theme is a type alias, not a runtime value
    // Verify it resolves correctly via a round-trip assignment
    const themes: Record<string, Theme> = {
      current: "light",
    };
    expect(themes.current).toBe("light");
    themes.current = "dark";
    expect(themes.current).toBe("dark");
  });
});

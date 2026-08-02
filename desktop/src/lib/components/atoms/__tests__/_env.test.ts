import { describe, it, expect } from "vitest";

describe("env check", () => {
  it("has document", () => {
    expect(typeof document).toBe("object");
  });
  it("has window", () => {
    expect(typeof window).toBe("object");
  });
});

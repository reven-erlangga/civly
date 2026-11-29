import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  _resetScrollMemory,
  applyScrollTop,
  forgetScrollTop,
  getRememberedScrollTop,
  rememberScrollTop,
} from "./scroll-memory.util";

describe("scroll memory", () => {
  beforeEach(() => {
    _resetScrollMemory();
  });

  it("stores and returns an offset per key", () => {
    rememberScrollTop("procurement-detail:p1", 420);
    rememberScrollTop("procurement-detail:p2", 90);

    expect(getRememberedScrollTop("procurement-detail:p1")).toBe(420);
    expect(getRememberedScrollTop("procurement-detail:p2")).toBe(90);
    expect(getRememberedScrollTop("unknown")).toBe(0);
  });

  it("ignores empty keys and resets negative offsets to 0", () => {
    rememberScrollTop("", 100);
    expect(getRememberedScrollTop("")).toBe(0);

    rememberScrollTop("k", 100);
    rememberScrollTop("k", -5);
    expect(getRememberedScrollTop("k")).toBe(0);
  });

  it("forgets a key", () => {
    rememberScrollTop("k", 10);
    forgetScrollTop("k");
    expect(getRememberedScrollTop("k")).toBe(0);
  });

  it("applies the offset to an element", () => {
    const el = document.createElement("div");
    applyScrollTop(el, 250);
    expect(el.scrollTop).toBe(250);
  });

  it("does nothing for empty elements or zero offsets", () => {
    expect(() => applyScrollTop(null, 100)).not.toThrow();
    const el = document.createElement("div");
    applyScrollTop(el, 0);
    expect(el.scrollTop).toBe(0);
  });

  it("retries while the browser still clamps the offset", () => {
    const el = document.createElement("div");
    let current = 0;
    Object.defineProperty(el, "scrollTop", {
      configurable: true,
      get: () => current,
      set: (value: number) => {
        // Simulate a short container: first assignment is clamped.
        current = Math.min(value, current === 0 ? 50 : value);
      },
    });
    const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 0;
    });

    applyScrollTop(el, 300, 2);

    expect(el.scrollTop).toBe(300);
    expect(raf).toHaveBeenCalled();
    raf.mockRestore();
  });
});

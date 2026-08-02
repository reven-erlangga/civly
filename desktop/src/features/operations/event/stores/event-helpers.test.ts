import { describe, it, expect, beforeAll } from "vitest";
import { get } from "svelte/store";

// Pure helper functions extracted from event.stores for testing
function normalizeMonthYear(month: number, year: number) {
  const date = new Date(year, month, 1);
  return {
    month: date.getMonth(),
    year: date.getFullYear(),
  };
}

function createInitialDate() {
  const now = new Date();
  return {
    month: now.getMonth(),
    year: now.getFullYear(),
  };
}

function getDaysInMonth(month: number, year: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(month: number, year: number): number {
  return new Date(year, month, 1).getDay();
}

function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

describe("Event calendar helpers", () => {
  describe("normalizeMonthYear", () => {
    it("normalizes valid month/year", () => {
      const result = normalizeMonthYear(5, 2026);
      expect(result.month).toBe(5);
      expect(result.year).toBe(2026);
    });

    it("normalizes negative month (wraps to previous year)", () => {
      const result = normalizeMonthYear(-1, 2026);
      expect(result.month).toBe(11);
      expect(result.year).toBe(2025);
    });

    it("normalizes month 12 (wraps to next year)", () => {
      const result = normalizeMonthYear(12, 2026);
      expect(result.month).toBe(0);
      expect(result.year).toBe(2027);
    });

    it("normalizes large month offset", () => {
      const result = normalizeMonthYear(24, 2026);
      expect(result.month).toBe(0);
      expect(result.year).toBe(2028);
    });
  });

  describe("createInitialDate", () => {
    it("returns current month and year", () => {
      const now = new Date();
      const result = createInitialDate();
      expect(result.month).toBe(now.getMonth());
      expect(result.year).toBe(now.getFullYear());
    });
  });

  describe("getDaysInMonth", () => {
    it("returns 31 for January", () => {
      expect(getDaysInMonth(0, 2026)).toBe(31);
    });

    it("returns 28 for February 2026 (non-leap)", () => {
      expect(getDaysInMonth(1, 2026)).toBe(28);
    });

    it("returns 29 for February 2024 (leap year)", () => {
      expect(getDaysInMonth(1, 2024)).toBe(29);
    });

    it("returns 30 for April", () => {
      expect(getDaysInMonth(3, 2026)).toBe(30);
    });
  });

  describe("getFirstDayOfMonth", () => {
    it("returns correct day for known month", () => {
      // Jan 1 2026 = Thursday (4)
      expect(getFirstDayOfMonth(0, 2026)).toBe(4);
    });

    it("returns 0 for Sunday", () => {
      // March 1 2026 = Sunday (0)
      expect(getFirstDayOfMonth(2, 2026)).toBe(0);
    });
  });

  describe("isSameDay", () => {
    it("returns true for same date", () => {
      expect(isSameDay(new Date(2026, 0, 15), new Date(2026, 0, 15))).toBe(true);
    });

    it("returns false for different dates", () => {
      expect(isSameDay(new Date(2026, 0, 15), new Date(2026, 0, 16))).toBe(false);
    });

    it("returns false for different months", () => {
      expect(isSameDay(new Date(2026, 0, 15), new Date(2026, 1, 15))).toBe(false);
    });

    it("returns false for different years", () => {
      expect(isSameDay(new Date(2025, 0, 15), new Date(2026, 0, 15))).toBe(false);
    });
  });
});

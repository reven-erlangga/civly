import { describe, it, expect } from "vitest";
import { setLanguage } from "$lib/utils/i18n";
import {
    getEventDateParts,
    formatEventTime,
    formatEventDateTime,
    normalizeMonthYear,
    createInitialDate,
    getDaysInMonth,
    getFirstDayOfMonth,
    isSameDay,
} from "./event-format.util";

describe("event-format.util", () => {
    it("getEventDateParts splits ISO dates (0-based month)", () => {
        expect(getEventDateParts({ eventDate: "2026-08-29T10:00:00" })).toEqual({
            day: 29,
            month: 7,
            year: 2026,
        });
    });

    it("formatEventTime renders a short time (en locale)", async () => {
        await setLanguage("en");
        try {
            expect(formatEventTime("2026-08-29T10:00:00")).toMatch(/10:00/);
        } finally {
            await setLanguage("id");
        }
    });

    it("formatEventDateTime renders a long date", () => {
        const out = formatEventDateTime("2026-08-29T10:00:00");
        expect(out).toMatch(/2026/);
        expect(out).toMatch(/August|29/);
    });

    it("normalizeMonthYear wraps month overflow", () => {
        expect(normalizeMonthYear(5, 2026)).toEqual({ month: 5, year: 2026 });
        expect(normalizeMonthYear(-1, 2026)).toEqual({ month: 11, year: 2025 });
        expect(normalizeMonthYear(12, 2026)).toEqual({ month: 0, year: 2027 });
        expect(normalizeMonthYear(24, 2026)).toEqual({ month: 0, year: 2028 });
    });

    it("createInitialDate returns the current month and year", () => {
        const now = new Date();
        expect(createInitialDate()).toEqual({ month: now.getMonth(), year: now.getFullYear() });
    });

    it("getDaysInMonth handles leap years", () => {
        expect(getDaysInMonth(0, 2026)).toBe(31);
        expect(getDaysInMonth(1, 2026)).toBe(28);
        expect(getDaysInMonth(1, 2024)).toBe(29);
        expect(getDaysInMonth(3, 2026)).toBe(30);
    });

    it("getFirstDayOfMonth returns the weekday", () => {
        expect(getFirstDayOfMonth(0, 2026)).toBe(4); // Jan 1 2026 = Thursday
        expect(getFirstDayOfMonth(2, 2026)).toBe(0); // Mar 1 2026 = Sunday
    });

    it("isSameDay ignores time", () => {
        expect(isSameDay(new Date(2026, 0, 15, 8), new Date(2026, 0, 15, 20))).toBe(true);
        expect(isSameDay(new Date(2026, 0, 15), new Date(2026, 0, 16))).toBe(false);
        expect(isSameDay(new Date(2026, 0, 15), new Date(2026, 1, 15))).toBe(false);
        expect(isSameDay(new Date(2025, 0, 15), new Date(2026, 0, 15))).toBe(false);
    });
});

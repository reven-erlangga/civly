import { describe, it, expect } from "vitest";
import { parseDate } from "./converter.util";

describe("parseDate", () => {
    it("parses DD/MM/YYYY HH:MM:SS", () => {
        const ms = parseDate("09/08/2026 13:30:45");
        const d = new Date(ms);
        expect(d.getFullYear()).toBe(2026);
        expect(d.getMonth()).toBe(7); // 0-indexed August
        expect(d.getDate()).toBe(9);
        expect(d.getHours()).toBe(13);
        expect(d.getMinutes()).toBe(30);
        expect(d.getSeconds()).toBe(45);
    });

    it("returns 0 for malformed input", () => {
        expect(parseDate("not-a-date")).toBe(0);
        expect(parseDate("")).toBe(0);
    });
});

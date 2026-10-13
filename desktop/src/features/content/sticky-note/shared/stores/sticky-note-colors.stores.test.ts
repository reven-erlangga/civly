import { describe, it, expect } from "vitest";
import { STICKY_NOTE_COLORS, randomStickyColor } from "./sticky-note-colors.stores";

describe("sticky-note colors", () => {
    it("defines a palette with unique hex values and labels", () => {
        const values = STICKY_NOTE_COLORS.map((c) => c.value);
        expect(values.length).toBeGreaterThan(5);
        expect(new Set(values).size).toBe(values.length);
        for (const c of STICKY_NOTE_COLORS) {
            expect(c.value).toMatch(/^#[0-9a-f]{6}$/i);
            expect(c.label.length).toBeGreaterThan(0);
        }
    });

    it("randomStickyColor always returns a palette color (never the dark one)", () => {
        const dark = STICKY_NOTE_COLORS[STICKY_NOTE_COLORS.length - 1];
        const lightValues = new Set(
            STICKY_NOTE_COLORS.slice(0, -1).map((c) => c.value),
        );
        for (let i = 0; i < 200; i++) {
            const color = randomStickyColor();
            expect(lightValues.has(color)).toBe(true);
            expect(color).not.toBe(dark.value);
        }
    });
});

import { describe, it, expect } from "vitest";
import { Box, Wrench, Calendar, FileText } from "@lucide/svelte";
import { typeIcon, typeLabel } from "./trash-format.util";

describe("trash-format.util", () => {
    it("typeIcon maps types to icon components", () => {
        expect(typeIcon("procurement")).toBe(Box);
        expect(typeIcon("project")).toBe(Box);
        expect(typeIcon("banner")).toBe(Box);
        expect(typeIcon("ticket")).toBe(Wrench);
        expect(typeIcon("event")).toBe(Calendar);
        expect(typeIcon("other")).toBe(FileText);
    });

    it("typeLabel returns a label for every type", () => {
        expect(typeLabel("project")).toBe("Pengadaan");
        expect(typeLabel("banner")).toBe("Banner");
        for (const type of ["procurement", "ticket", "file", "other"]) {
            expect(typeof typeLabel(type)).toBe("string");
            expect(typeLabel(type).length).toBeGreaterThan(0);
        }
    });
});

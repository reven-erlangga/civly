import { describe, it, expect } from "vitest";
import { stickyNoteFormSchema } from "./sticky-note.schema";

describe("stickyNoteFormSchema", () => {
    it("accepts a valid note", () => {
        const parsed = stickyNoteFormSchema.safeParse({ title: "Catatan", content: "Isi" });
        expect(parsed.success).toBe(true);
    });

    it("rejects titles under 2 chars or over 100", () => {
        expect(stickyNoteFormSchema.safeParse({ title: "C", content: "x" }).success).toBe(false);
        expect(stickyNoteFormSchema.safeParse({ title: "C".repeat(101), content: "x" }).success).toBe(false);
    });

    it("requires non-empty content", () => {
        expect(stickyNoteFormSchema.safeParse({ title: "Catatan", content: "" }).success).toBe(false);
    });

    it("defaults the color when omitted", () => {
        const parsed = stickyNoteFormSchema.parse({ title: "Catatan", content: "Isi" });
        expect(parsed.color).toBe("#ffeef8");
    });
});

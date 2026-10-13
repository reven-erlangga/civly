import { describe, it, expect } from "vitest";
import { eventFormSchema } from "./event.schema";

describe("eventFormSchema", () => {
    const valid = { title: "Rapat Pengadaan", eventDate: "2026-09-01T10:00" };

    it("accepts a minimal valid form", () => {
        expect(eventFormSchema.safeParse(valid).success).toBe(true);
    });

    it("rejects titles under 2 chars or over 150", () => {
        expect(eventFormSchema.safeParse({ ...valid, title: "R" }).success).toBe(false);
        expect(eventFormSchema.safeParse({ ...valid, title: "R".repeat(151) }).success).toBe(false);
    });

    it("requires an eventDate", () => {
        expect(eventFormSchema.safeParse({ title: "Rapat" }).success).toBe(false);
        expect(eventFormSchema.safeParse({ ...valid, eventDate: "" }).success).toBe(false);
    });

    it("caps the description at 500 chars", () => {
        expect(eventFormSchema.safeParse({ ...valid, description: "x".repeat(500) }).success).toBe(true);
        expect(eventFormSchema.safeParse({ ...valid, description: "x".repeat(501) }).success).toBe(false);
    });
});

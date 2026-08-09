import { describe, it, expect } from "vitest";
import { eventFormSchema } from "./event.schema";

describe("eventFormSchema", () => {
  it("rejects empty title", () => {
    const result = eventFormSchema.safeParse({ title: "", eventDate: "2026-08-15" });
    expect(result.success).toBe(false);
  });

  it("rejects title with 1 character", () => {
    const result = eventFormSchema.safeParse({ title: "A", eventDate: "2026-08-15" });
    expect(result.success).toBe(false);
  });

  it("accepts valid event", () => {
    const result = eventFormSchema.safeParse({
      title: "Project Meeting",
      eventDate: "2026-08-15T10:00:00Z",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing eventDate", () => {
    const result = eventFormSchema.safeParse({ title: "Meeting" });
    expect(result.success).toBe(false);
  });

  it("accepts optional description", () => {
    const result = eventFormSchema.safeParse({
      title: "Workshop",
      eventDate: "2026-09-01",
      description: "A workshop description",
    });
    expect(result.success).toBe(true);
  });

  it("accepts empty description", () => {
    const result = eventFormSchema.safeParse({
      title: "Workshop",
      eventDate: "2026-09-01",
      description: "",
    });
    expect(result.success).toBe(true);
  });

  it("rejects description over 500 chars", () => {
    const result = eventFormSchema.safeParse({
      title: "Workshop",
      eventDate: "2026-09-01",
      description: "A".repeat(501),
    });
    expect(result.success).toBe(false);
  });

  it("accepts optional projectId", () => {
    const result = eventFormSchema.safeParse({
      title: "Sync",
      eventDate: "2026-10-01",
      projectId: "prj-123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects title over 150 chars", () => {
    const result = eventFormSchema.safeParse({
      title: "A".repeat(151),
      eventDate: "2026-10-01",
    });
    expect(result.success).toBe(false);
  });
});

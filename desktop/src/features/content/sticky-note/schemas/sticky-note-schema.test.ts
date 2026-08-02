import { describe, it, expect } from "vitest";
import { stickyNoteFormSchema } from "./sticky-note.schema";

describe("stickyNoteFormSchema", () => {
  it("rejects empty title", () => {
    const result = stickyNoteFormSchema.safeParse({ title: "", content: "some content" });
    expect(result.success).toBe(false);
  });

  it("rejects title with 1 character", () => {
    const result = stickyNoteFormSchema.safeParse({ title: "A", content: "content" });
    expect(result.success).toBe(false);
  });

  it("rejects empty content", () => {
    const result = stickyNoteFormSchema.safeParse({ title: "Note Title", content: "" });
    expect(result.success).toBe(false);
  });

  it("accepts valid sticky note", () => {
    const result = stickyNoteFormSchema.safeParse({
      title: "My Note",
      content: "This is the content",
    });
    expect(result.success).toBe(true);
  });

  it("applies default color", () => {
    const result = stickyNoteFormSchema.safeParse({
      title: "My Note",
      content: "Content here",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.color).toBe("#ffeef8");
    }
  });

  it("accepts custom color", () => {
    const result = stickyNoteFormSchema.safeParse({
      title: "My Note",
      content: "Content",
      color: "#ff0000",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.color).toBe("#ff0000");
    }
  });

  it("rejects title over 100 characters", () => {
    const result = stickyNoteFormSchema.safeParse({
      title: "A".repeat(101),
      content: "Content",
    });
    expect(result.success).toBe(false);
  });

  it("accepts title exactly 100 characters", () => {
    const result = stickyNoteFormSchema.safeParse({
      title: "A".repeat(100),
      content: "Content",
    });
    expect(result.success).toBe(true);
  });

  it("accepts color as optional field", () => {
    const result = stickyNoteFormSchema.safeParse({
      title: "Note",
      content: "Content",
    });
    expect(result.success).toBe(true);
  });
});

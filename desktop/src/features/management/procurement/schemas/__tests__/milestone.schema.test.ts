import { describe, it, expect } from "vitest";
import { milestoneFormSchema, type MilestoneFormValues } from "../milestone.schema";

describe("milestoneFormSchema", () => {
  describe("valid data", () => {
    it("accepts minimal valid input", () => {
      const result = milestoneFormSchema.safeParse({ name: "Task A" });
      expect(result.success).toBe(true);
    });

    it("accepts full valid input", () => {
      const result = milestoneFormSchema.safeParse({
        name: "Task A",
        description: "A description",
        targetDate: "2026-12-31",
        id: "ms-1",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe("Task A");
        expect(result.data.description).toBe("A description");
        expect(result.data.targetDate).toBe("2026-12-31");
        expect(result.data.id).toBe("ms-1");
      }
    });

    it("accepts empty description", () => {
      const result = milestoneFormSchema.safeParse({
        name: "Task A",
        description: "",
      });
      expect(result.success).toBe(true);
    });

    it("accepts empty targetDate", () => {
      const result = milestoneFormSchema.safeParse({
        name: "Task A",
        targetDate: "",
      });
      expect(result.success).toBe(true);
    });

    it("accepts omitted optional fields", () => {
      const result = milestoneFormSchema.safeParse({ name: "Task A" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.description).toBeUndefined();
        expect(result.data.targetDate).toBeUndefined();
        expect(result.data.id).toBeUndefined();
      }
    });
  });

  describe("invalid data", () => {
    it("rejects empty name", () => {
      const result = milestoneFormSchema.safeParse({ name: "" });
      expect(result.success).toBe(false);
    });

    it("rejects too short name (less than 2 chars)", () => {
      const result = milestoneFormSchema.safeParse({ name: "A" });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toContain("name");
      }
    });

    it("rejects name exceeding 200 chars", () => {
      const result = milestoneFormSchema.safeParse({ name: "A".repeat(201) });
      expect(result.success).toBe(false);
    });

    it("rejects description exceeding 500 chars", () => {
      const result = milestoneFormSchema.safeParse({
        name: "Task A",
        description: "A".repeat(501),
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing name", () => {
      const result = milestoneFormSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe("type inference", () => {
    it("infers MilestoneFormValues type from schema", () => {
      const values: MilestoneFormValues = { name: "Task A" };
      expect(values.name).toBe("Task A");
    });
  });
});

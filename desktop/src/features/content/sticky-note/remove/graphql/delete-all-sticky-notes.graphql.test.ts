import { describe, it, expect } from "vitest";
import { DELETE_ALL_STICKY_NOTES_MUTATION } from "./delete-all-sticky-notes.graphql";

describe("DELETE_ALL_STICKY_NOTES_MUTATION", () => {
  it("is defined", () => {
    expect(DELETE_ALL_STICKY_NOTES_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(DELETE_ALL_STICKY_NOTES_MUTATION.loc?.source?.body).toBeDefined();
    const body = DELETE_ALL_STICKY_NOTES_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the DeleteAllStickyNotes mutation", () => {
    const body = DELETE_ALL_STICKY_NOTES_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation DeleteAllStickyNotes");
  });

  it("has no variables", () => {
    const body = DELETE_ALL_STICKY_NOTES_MUTATION.loc?.source?.body || "";
    expect(body).not.toContain("$");
  });

  it("requests deleteAllStickyNotes field", () => {
    const body = DELETE_ALL_STICKY_NOTES_MUTATION.loc?.source?.body || "";
    expect(body).toContain("deleteAllStickyNotes");
  });
});

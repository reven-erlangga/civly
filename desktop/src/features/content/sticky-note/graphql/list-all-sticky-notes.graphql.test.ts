import { describe, it, expect } from "vitest";
import { LIST_ALL_STICKY_NOTES_QUERY } from "./list-all-sticky-notes.graphql";

describe("LIST_ALL_STICKY_NOTES_QUERY", () => {
  it("is defined", () => {
    expect(LIST_ALL_STICKY_NOTES_QUERY).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(LIST_ALL_STICKY_NOTES_QUERY.loc?.source?.body).toBeDefined();
    const body = LIST_ALL_STICKY_NOTES_QUERY.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the ListAllStickyNotes query", () => {
    const body = LIST_ALL_STICKY_NOTES_QUERY.loc?.source?.body || "";
    expect(body).toContain("query ListAllStickyNotes");
  });

  it("has no variables", () => {
    const body = LIST_ALL_STICKY_NOTES_QUERY.loc?.source?.body || "";
    expect(body).not.toContain("$");
  });

  it("requests id, pcFingerprint, title, content, color, createdAt, updatedAt fields", () => {
    const body = LIST_ALL_STICKY_NOTES_QUERY.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("pcFingerprint");
    expect(body).toContain("title");
    expect(body).toContain("content");
    expect(body).toContain("color");
    expect(body).toContain("createdAt");
    expect(body).toContain("updatedAt");
  });
});

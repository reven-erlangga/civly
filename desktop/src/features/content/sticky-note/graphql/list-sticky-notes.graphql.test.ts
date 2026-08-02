import { describe, it, expect } from "vitest";
import { LIST_STICKY_NOTES_QUERY } from "./list-sticky-notes.graphql";

describe("LIST_STICKY_NOTES_QUERY", () => {
  it("is defined", () => {
    expect(LIST_STICKY_NOTES_QUERY).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(LIST_STICKY_NOTES_QUERY.loc?.source?.body).toBeDefined();
    const body = LIST_STICKY_NOTES_QUERY.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the ListStickyNotes query", () => {
    const body = LIST_STICKY_NOTES_QUERY.loc?.source?.body || "";
    expect(body).toContain("query ListStickyNotes");
  });

  it("contains $limit: Int variable", () => {
    const body = LIST_STICKY_NOTES_QUERY.loc?.source?.body || "";
    expect(body).toContain("limit");
    expect(body).toContain("Int");
  });

  it("requests id, pcFingerprint, title, content, color, createdAt, updatedAt fields", () => {
    const body = LIST_STICKY_NOTES_QUERY.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("pcFingerprint");
    expect(body).toContain("title");
    expect(body).toContain("content");
    expect(body).toContain("color");
    expect(body).toContain("createdAt");
    expect(body).toContain("updatedAt");
  });
});

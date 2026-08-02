import { describe, it, expect } from "vitest";
import { UPDATE_STICKY_NOTE_MUTATION } from "./update-sticky-note.graphql";

describe("UPDATE_STICKY_NOTE_MUTATION", () => {
  it("is defined", () => {
    expect(UPDATE_STICKY_NOTE_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(UPDATE_STICKY_NOTE_MUTATION.loc?.source?.body).toBeDefined();
    const body = UPDATE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the UpdateStickyNote mutation", () => {
    const body = UPDATE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation UpdateStickyNote");
  });

  it("contains UpdateStickyNoteInput variable", () => {
    const body = UPDATE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body).toContain("UpdateStickyNoteInput");
  });

  it("requests id, title, content, color, updatedAt fields", () => {
    const body = UPDATE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("title");
    expect(body).toContain("content");
    expect(body).toContain("color");
    expect(body).toContain("updatedAt");
  });
});

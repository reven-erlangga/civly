import { describe, it, expect } from "vitest";
import { CREATE_STICKY_NOTE_MUTATION } from "./create-sticky-note.graphql";

describe("CREATE_STICKY_NOTE_MUTATION", () => {
  it("is defined", () => {
    expect(CREATE_STICKY_NOTE_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(CREATE_STICKY_NOTE_MUTATION.loc?.source?.body).toBeDefined();
    const body = CREATE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the CreateStickyNote mutation", () => {
    const body = CREATE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation CreateStickyNote");
  });

  it("contains CreateStickyNoteInput variable", () => {
    const body = CREATE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body).toContain("CreateStickyNoteInput");
  });

  it("requests id, pcFingerprint, title, content, color, createdAt fields", () => {
    const body = CREATE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("pcFingerprint");
    expect(body).toContain("title");
    expect(body).toContain("content");
    expect(body).toContain("color");
    expect(body).toContain("createdAt");
  });
});

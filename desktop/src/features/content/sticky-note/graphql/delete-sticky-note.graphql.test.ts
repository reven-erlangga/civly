import { describe, it, expect } from "vitest";
import { DELETE_STICKY_NOTE_MUTATION } from "./delete-sticky-note.graphql";

describe("DELETE_STICKY_NOTE_MUTATION", () => {
  it("is defined", () => {
    expect(DELETE_STICKY_NOTE_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(DELETE_STICKY_NOTE_MUTATION.loc?.source?.body).toBeDefined();
    const body = DELETE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the DeleteStickyNote mutation", () => {
    const body = DELETE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation DeleteStickyNote");
  });

  it("contains $id: UUID! variable", () => {
    const body = DELETE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body).toContain("UUID");
    expect(body).toContain("$id");
  });

  it("requests deleteStickyNote field", () => {
    const body = DELETE_STICKY_NOTE_MUTATION.loc?.source?.body || "";
    expect(body).toContain("deleteStickyNote");
  });
});

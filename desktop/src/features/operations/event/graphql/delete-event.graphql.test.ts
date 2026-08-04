import { describe, it, expect } from "vitest";
import { DELETE_EVENT_MUTATION } from "./delete-event.graphql";

describe("DELETE_EVENT_MUTATION", () => {
  it("is defined", () => {
    expect(DELETE_EVENT_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    const body = DELETE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the DeleteEvent mutation", () => {
    const body = DELETE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation DeleteEvent");
  });

  it("uses id variable", () => {
    const body = DELETE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body).toContain("$id: UUID!");
  });
});

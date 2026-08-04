import { describe, it, expect } from "vitest";
import { UPDATE_EVENT_MUTATION } from "./update-event.graphql";

describe("UPDATE_EVENT_MUTATION", () => {
  it("is defined", () => {
    expect(UPDATE_EVENT_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    const body = UPDATE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the UpdateEvent mutation", () => {
    const body = UPDATE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation UpdateEvent");
  });

  it("uses id and UpdateEventInput variables", () => {
    const body = UPDATE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body).toContain("$id: UUID!");
    expect(body).toContain("UpdateEventInput");
  });

  it("requests event fields", () => {
    const body = UPDATE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("title");
    expect(body).toContain("description");
    expect(body).toContain("eventDate");
    expect(body).toContain("projectId");
  });
});

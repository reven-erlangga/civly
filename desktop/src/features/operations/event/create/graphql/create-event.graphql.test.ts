import { describe, it, expect } from "vitest";
import { CREATE_EVENT_MUTATION } from "./create-event.graphql";

describe("CREATE_EVENT_MUTATION", () => {
  it("is defined", () => {
    expect(CREATE_EVENT_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(CREATE_EVENT_MUTATION.loc?.source?.body).toBeDefined();
    const body = CREATE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the CreateEvent mutation", () => {
    const body = CREATE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation CreateEvent");
  });

  it("contains CreateEventInput variable", () => {
    const body = CREATE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body).toContain("CreateEventInput");
  });

  it("requests event fields (id, title, description, eventDate, projectId, createdAt)", () => {
    const body = CREATE_EVENT_MUTATION.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("title");
    expect(body).toContain("description");
    expect(body).toContain("eventDate");
    expect(body).toContain("projectId");
    expect(body).toContain("createdAt");
  });
});

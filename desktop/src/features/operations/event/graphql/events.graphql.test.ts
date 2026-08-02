import { describe, it, expect } from "vitest";
import { EVENTS_QUERY } from "./events.graphql";

describe("EVENTS_QUERY", () => {
  it("is defined", () => {
    expect(EVENTS_QUERY).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(EVENTS_QUERY.loc?.source?.body).toBeDefined();
    const body = EVENTS_QUERY.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the Events query", () => {
    const body = EVENTS_QUERY.loc?.source?.body || "";
    expect(body).toContain("query Events");
  });

  it("contains month and year variables", () => {
    const body = EVENTS_QUERY.loc?.source?.body || "";
    expect(body).toContain("month");
    expect(body).toContain("year");
  });

  it("requests event fields (id, title, description, eventDate, createdAt)", () => {
    const body = EVENTS_QUERY.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("title");
    expect(body).toContain("description");
    expect(body).toContain("eventDate");
    expect(body).toContain("createdAt");
  });
});

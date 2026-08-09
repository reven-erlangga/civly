import { describe, it, expect } from "vitest";
import { EVENTS_BY_IDS_QUERY } from "./events-by-ids.graphql";

describe("EVENTS_BY_IDS_QUERY", () => {
  it("is defined", () => {
    expect(EVENTS_BY_IDS_QUERY).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(EVENTS_BY_IDS_QUERY.loc?.source?.body).toBeDefined();
    const body = EVENTS_BY_IDS_QUERY.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the EventsByIds query", () => {
    const body = EVENTS_BY_IDS_QUERY.loc?.source?.body || "";
    expect(body).toContain("query EventsByIds");
  });

  it("contains ids variable of type UUID", () => {
    const body = EVENTS_BY_IDS_QUERY.loc?.source?.body || "";
    expect(body).toContain("ids");
    expect(body).toContain("UUID");
  });

  it("requests event fields (id, title, description, eventDate, createdAt)", () => {
    const body = EVENTS_BY_IDS_QUERY.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("title");
    expect(body).toContain("description");
    expect(body).toContain("eventDate");
    expect(body).toContain("createdAt");
  });
});

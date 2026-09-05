import { describe, it, expect } from "vitest";
import { SMART_SEARCH_QUERY } from "./smart-search.graphql";

describe("SMART_SEARCH_QUERY", () => {
  it("is defined", () => {
    expect(SMART_SEARCH_QUERY).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(SMART_SEARCH_QUERY.loc?.source?.body).toBeDefined();
    const body = SMART_SEARCH_QUERY.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the SmartSearch query operation", () => {
    const body = SMART_SEARCH_QUERY.loc?.source?.body || "";
    expect(body).toContain("query SmartSearch");
  });

  it("requests smartSearch field", () => {
    const body = SMART_SEARCH_QUERY.loc?.source?.body || "";
    expect(body).toContain("smartSearch");
  });
});

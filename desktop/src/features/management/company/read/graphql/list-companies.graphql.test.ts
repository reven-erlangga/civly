import { describe, it, expect } from "vitest";
import { LIST_COMPANIES_QUERY } from "./list-companies.graphql";

describe("LIST_COMPANIES_QUERY", () => {
  it("is defined", () => {
    expect(LIST_COMPANIES_QUERY).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(LIST_COMPANIES_QUERY.loc?.source?.body).toBeDefined();
    const body = LIST_COMPANIES_QUERY.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the Companies query", () => {
    const body = LIST_COMPANIES_QUERY.loc?.source?.body || "";
    expect(body).toContain("query Companies");
  });

  it("requests company fields (id, name, code, email, phone, fax)", () => {
    const body = LIST_COMPANIES_QUERY.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("name");
    expect(body).toContain("code");
    expect(body).toContain("email");
    expect(body).toContain("phone");
    expect(body).toContain("fax");
  });

  it("requests createdAt and updatedAt", () => {
    const body = LIST_COMPANIES_QUERY.loc?.source?.body || "";
    expect(body).toContain("createdAt");
    expect(body).toContain("updatedAt");
  });
});

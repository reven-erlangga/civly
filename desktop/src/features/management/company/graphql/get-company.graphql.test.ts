import { describe, it, expect } from "vitest";
import { GET_COMPANY_QUERY } from "./get-company.graphql";

describe("GET_COMPANY_QUERY", () => {
  it("is defined", () => {
    expect(GET_COMPANY_QUERY).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(GET_COMPANY_QUERY.loc?.source?.body).toBeDefined();
    const body = GET_COMPANY_QUERY.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the Company query", () => {
    const body = GET_COMPANY_QUERY.loc?.source?.body || "";
    expect(body).toContain("query Company");
  });

  it("contains UUID variable", () => {
    const body = GET_COMPANY_QUERY.loc?.source?.body || "";
    expect(body).toContain("UUID");
  });

  it("requests company fields (id, name, code, email, phone, fax)", () => {
    const body = GET_COMPANY_QUERY.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("name");
    expect(body).toContain("code");
    expect(body).toContain("email");
    expect(body).toContain("phone");
    expect(body).toContain("fax");
  });
});

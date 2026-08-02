import { describe, it, expect } from "vitest";
import { UPDATE_COMPANY_MUTATION } from "./update-company.graphql";

describe("UPDATE_COMPANY_MUTATION", () => {
  it("is defined", () => {
    expect(UPDATE_COMPANY_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(UPDATE_COMPANY_MUTATION.loc?.source?.body).toBeDefined();
    const body = UPDATE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the EditCompany mutation", () => {
    const body = UPDATE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation EditCompany");
  });

  it("contains UUID and UpdateCompanyInput variables", () => {
    const body = UPDATE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body).toContain("UUID");
    expect(body).toContain("UpdateCompanyInput");
  });

  it("requests company fields (id, name, code, email, phone, fax)", () => {
    const body = UPDATE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("name");
    expect(body).toContain("code");
    expect(body).toContain("email");
    expect(body).toContain("phone");
    expect(body).toContain("fax");
  });
});

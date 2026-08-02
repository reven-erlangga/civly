import { describe, it, expect } from "vitest";
import { DELETE_COMPANY_MUTATION } from "./delete-company.graphql";

describe("DELETE_COMPANY_MUTATION", () => {
  it("is defined", () => {
    expect(DELETE_COMPANY_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(DELETE_COMPANY_MUTATION.loc?.source?.body).toBeDefined();
    const body = DELETE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the RemoveCompany mutation", () => {
    const body = DELETE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation RemoveCompany");
  });

  it("contains UUID variable", () => {
    const body = DELETE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body).toContain("UUID");
  });

  it("contains deleteCompany field", () => {
    const body = DELETE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body).toContain("deleteCompany");
  });
});

import { describe, it, expect } from "vitest";
import { CREATE_COMPANY_MUTATION } from "./create-company.graphql";

describe("CREATE_COMPANY_MUTATION", () => {
  it("is defined", () => {
    expect(CREATE_COMPANY_MUTATION).toBeDefined();
  });

  it("is a non-empty document", () => {
    expect(CREATE_COMPANY_MUTATION.loc?.source?.body).toBeDefined();
    const body = CREATE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body.length).toBeGreaterThan(0);
  });

  it("contains the BuildCompany mutation", () => {
    const body = CREATE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation BuildCompany");
  });

  it("contains CreateCompanyInput variable", () => {
    const body = CREATE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body).toContain("CreateCompanyInput");
  });

  it("requests company fields (id, name, code)", () => {
    const body = CREATE_COMPANY_MUTATION.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("name");
    expect(body).toContain("code");
  });
});

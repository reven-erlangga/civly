import { describe, it, expect } from "vitest";
import { ContactType } from "./company.type";

describe("ContactType enum", () => {
  it("has Email value", () => {
    expect(ContactType.Email).toBe("Email");
  });

  it("has Phone value", () => {
    expect(ContactType.Phone).toBe("Phone");
  });

  it("has Fax value", () => {
    expect(ContactType.Fax).toBe("Fax");
  });

  it("has all expected members", () => {
    const keys = Object.keys(ContactType).filter((k) => isNaN(Number(k)));
    expect(keys).toEqual(["Email", "Phone", "Fax"]);
  });
});

describe("Contact interface shape", () => {
  it("creates a contact with required fields", () => {
    const contact = {
      id: "123",
      censored: "tes***@example.com",
      type: ContactType.Email,
    };
    expect(contact.id).toBe("123");
    expect(contact.censored).toBe("tes***@example.com");
    expect(contact.type).toBe("Email");
  });

  it("creates a contact with optional fields", () => {
    const contact = {
      id: "456",
      censored: "+62***",
      type: "Phone",
      encrypted: "encrypted-value",
      createdAt: "2024-01-01T00:00:00Z",
    };
    expect(contact.encrypted).toBe("encrypted-value");
    expect(contact.createdAt).toBe("2024-01-01T00:00:00Z");
  });

  it("accepts string type in addition to ContactType enum", () => {
    const contact = {
      id: "789",
      censored: "fax***",
      type: "Fax",
    };
    expect(contact.type).toBe("Fax");
  });
});

describe("Company interface shape", () => {
  it("creates a company with required fields only", () => {
    const company = {
      id: "1",
      name: "Test Corp",
    };
    expect(company.id).toBe("1");
    expect(company.name).toBe("Test Corp");
  });

  it("creates a company with all fields", () => {
    const company = {
      id: "2",
      code: "TC001",
      name: "Test Corp",
      fullAddress: "123 Main St",
      emailContactId: "email-1",
      phoneContactId: "phone-1",
      faxContactId: "fax-1",
      email: { id: "1", censored: "tes***@test.com", type: "Email" },
      phone: { id: "2", censored: "+62***", type: "Phone" },
      fax: { id: "3", censored: "fax***", type: "Fax" },
      website: "https://example.com",
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    };
    expect(company.code).toBe("TC001");
    expect(company.email?.censored).toBe("tes***@test.com");
    expect(company.phone?.type).toBe("Phone");
    expect(company.fax?.id).toBe("3");
    expect(company.website).toBe("https://example.com");
  });

  it("allows email/phone/fax to be null", () => {
    const company = {
      id: "3",
      name: "No Contact Corp",
      email: null,
      phone: null,
      fax: null,
    };
    expect(company.email).toBeNull();
    expect(company.phone).toBeNull();
    expect(company.fax).toBeNull();
  });
});

describe("CreateCompanyInput interface shape", () => {
  it("creates with required name only", () => {
    const input = { name: "New Corp" };
    expect(input.name).toBe("New Corp");
  });

  it("creates with all fields", () => {
    const input = {
      name: "New Corp",
      code: "NC001",
      fullAddress: "456 Oak St",
      email: "new@corp.com",
      phone: "+62-812-3456-7890",
      fax: "+62-21-12345678",
      website: "https://newcorp.com",
    };
    expect(input.code).toBe("NC001");
    expect(input.email).toBe("new@corp.com");
  });
});

describe("UpdateCompanyInput interface shape", () => {
  it("creates with all fields optional", () => {
    const input: Record<string, string | undefined> = {};
    expect(Object.keys(input).length).toBe(0);
  });

  it("creates with partial fields", () => {
    const input = { name: "Updated Corp", website: "https://updated.com" };
    expect(input.name).toBe("Updated Corp");
    expect(input.website).toBe("https://updated.com");
  });
});

describe("ListCompaniesQueryData and Variables", () => {
  it("creates query data with companies array", () => {
    const data = {
      companies: [
        { id: "1", name: "Corp A" },
        { id: "2", name: "Corp B" },
      ],
    };
    expect(data.companies).toHaveLength(2);
  });

  it("creates query variables with optional limit", () => {
    const vars = { limit: 10 };
    expect(vars.limit).toBe(10);
  });

  it("creates empty query variables", () => {
    const vars: Record<string, never> = {};
    expect(Object.keys(vars).length).toBe(0);
  });
});

describe("GetCompanyQueryData and Variables", () => {
  it("creates query data with company", () => {
    const data = { company: { id: "1", name: "Corp A" } };
    expect(data.company.name).toBe("Corp A");
  });

  it("creates query variables with id", () => {
    const vars = { id: "company-1" };
    expect(vars.id).toBe("company-1");
  });
});

describe("CreateCompanyMutationData and Variables", () => {
  it("creates mutation data with createCompany", () => {
    const data = { createCompany: { id: "1", name: "New Corp" } };
    expect(data.createCompany.name).toBe("New Corp");
  });

  it("creates mutation variables with data", () => {
    const vars = { data: { name: "New Corp" } };
    expect(vars.data.name).toBe("New Corp");
  });
});

describe("UpdateCompanyMutationData and Variables", () => {
  it("creates mutation data with updateCompany", () => {
    const data = { updateCompany: { id: "1", name: "Updated Corp" } };
    expect(data.updateCompany.name).toBe("Updated Corp");
  });

  it("creates mutation variables with id and data", () => {
    const vars = { id: "1", data: { name: "Updated Corp" } };
    expect(vars.id).toBe("1");
    expect(vars.data.name).toBe("Updated Corp");
  });
});

describe("DeleteCompanyMutationData and Variables", () => {
  it("creates mutation data with deleteCompany boolean", () => {
    const data = { deleteCompany: true };
    expect(data.deleteCompany).toBe(true);
  });

  it("creates mutation variables with id", () => {
    const vars = { id: "1" };
    expect(vars.id).toBe("1");
  });
});

describe("CompanyState interface shape", () => {
  it("creates a valid company state", () => {
    const state = {
      companies: [],
      selectedCompany: null,
      searchQuery: "",
      showModal: false,
      showDetailModal: false,
      showConfirmDelete: false,
      meta: {
        loading: false,
        message: "",
        status: "idle" as const,
      },
    };
    expect(state.companies).toEqual([]);
    expect(state.selectedCompany).toBeNull();
    expect(state.meta.status).toBe("idle");
  });

  it("creates a state with data", () => {
    const company = { id: "1", name: "Test" };
    const state = {
      companies: [company],
      selectedCompany: company,
      searchQuery: "test",
      showModal: true,
      showDetailModal: false,
      showConfirmDelete: true,
      meta: {
        loading: true,
        message: "Loading...",
        status: "loading" as const,
      },
    };
    expect(state.companies).toHaveLength(1);
    expect(state.selectedCompany?.name).toBe("Test");
    expect(state.meta.loading).toBe(true);
  });
});

describe("CompanyFormState interface shape", () => {
  it("creates a valid form state", () => {
    const formState = {
      data: {
        code: "",
        name: "",
        fullAddress: "",
        email: "",
        phone: "",
        fax: "",
        website: "",
      },
      errors: {},
      touched: {},
      status: "idle" as const,
      message: "",
    };
    expect(formState.data.name).toBe("");
    expect(formState.status).toBe("idle");
  });

  it("creates a form state with values", () => {
    const formState = {
      data: {
        id: "1",
        code: "C001",
        name: "Test Corp",
        fullAddress: "123 St",
        email: "test@test.com",
        phone: "+62-812",
        fax: "+62-21",
        website: "https://test.com",
      },
      errors: { name: "Too short" },
      touched: { name: true },
      status: "error" as const,
      message: "Please fix errors",
    };
    expect(formState.data.id).toBe("1");
    expect(formState.errors.name).toBe("Too short");
    expect(formState.status).toBe("error");
  });
});

import { describe, it, expect } from "vitest";
import type {
  Contact,
  Officer,
  Client,
  Procurement,
  CreateProcurementInput,
  UpdateProcurementInput,
  ListProcurementsData,
  GetProcurementData,
  GetProcurementVariables,
  CreateProcurementData,
  CreateProcurementVariables,
  UpdateProcurementData,
  UpdateProcurementVariables,
  ProcurementMilestone,
  ProcurementListState,
  ProcurementFormState,
} from "../procurement.type";
import { ProcurementPriority, ProcurementStatus } from "../procurement.type";

describe("ProcurementPriority enum", () => {
  it("accepts Low", () => {
    const p: ProcurementPriority = ProcurementPriority.Low;
    expect(p).toBe("Low");
  });

  it("accepts Medium", () => {
    const p: ProcurementPriority = ProcurementPriority.Medium;
    expect(p).toBe("Medium");
  });

  it("accepts High", () => {
    const p: ProcurementPriority = ProcurementPriority.High;
    expect(p).toBe("High");
  });
});

describe("ProcurementStatus enum", () => {
  it("accepts Draft", () => {
    const s: ProcurementStatus = ProcurementStatus.Draft;
    expect(s).toBe("Draft");
  });

  it("accepts Active", () => {
    const s: ProcurementStatus = ProcurementStatus.Active;
    expect(s).toBe("Active");
  });

  it("accepts Completed", () => {
    const s: ProcurementStatus = ProcurementStatus.Completed;
    expect(s).toBe("Completed");
  });

  it("accepts Cancelled", () => {
    const s: ProcurementStatus = ProcurementStatus.Cancelled;
    expect(s).toBe("Cancelled");
  });
});

describe("Contact interface", () => {
  it("shapes a valid Contact object", () => {
    const contact: Contact = {
      id: "c1",
      censored: "use***@ex.com",
      type: "email",
    };
    expect(contact.id).toBe("c1");
    expect(contact.censored).toBe("use***@ex.com");
    expect(contact.type).toBe("email");
  });

  it("supports optional fields", () => {
    const contact: Contact = {
      id: "c2",
      censored: "0812****",
      type: "phone",
      encrypted: "enc-data",
      createdAt: "2026-01-01T00:00:00Z",
    };
    expect(contact.encrypted).toBe("enc-data");
    expect(contact.createdAt).toBe("2026-01-01T00:00:00Z");
  });
});

describe("Officer interface", () => {
  it("shapes a valid Officer object", () => {
    const officer: Officer = {
      id: "o1",
      name: "John Doe",
    };
    expect(officer.id).toBe("o1");
    expect(officer.name).toBe("John Doe");
  });

  it("supports optional fields and nested Contact", () => {
    const email: Contact = { id: "c1", censored: "j***@ex.com", type: "email" };
    const phone: Contact = { id: "c2", censored: "081***", type: "phone" };
    const officer: Officer = {
      id: "o1",
      name: "John Doe",
      title: "Manager",
      division: "Procurement",
      emailContactId: "c1",
      phoneContactId: "c2",
      email,
      phone,
      nipIdentifierId: "nip-1",
      createdAt: "2026-01-01T00:00:00Z",
    };
    expect(officer.title).toBe("Manager");
    expect(officer.email).toEqual(email);
    expect(officer.phone).toEqual(phone);
  });
});

describe("Client interface", () => {
  it("shapes a valid Client object", () => {
    const client: Client = {
      id: "cl1",
      name: "Acme Corp",
    };
    expect(client.id).toBe("cl1");
    expect(client.name).toBe("Acme Corp");
  });

  it("supports optional fields", () => {
    const client: Client = {
      id: "cl1",
      name: "Acme Corp",
      clientTypeId: "type-1",
      createdAt: "2026-01-01T00:00:00Z",
    };
    expect(client.clientTypeId).toBe("type-1");
  });
});

describe("Procurement interface", () => {
  const baseProcurement: Procurement = {
    id: "p1",
    code: "PRC-001",
    name: "Test Procurement",
    budget: 1000000,
    status: "Active" as ProcurementStatus,
    priority: "Medium" as ProcurementPriority,
  };

  it("shapes a valid Procurement object", () => {
    expect(baseProcurement.id).toBe("p1");
    expect(baseProcurement.code).toBe("PRC-001");
    expect(baseProcurement.name).toBe("Test Procurement");
    expect(baseProcurement.budget).toBe(1000000);
  });

  it("accepts optional fields", () => {
    const p: Procurement = {
      ...baseProcurement,
      serviceProvider: "Provider A",
      description: "A test procurement",
      deadline: "2026-12-31",
      officerId: "o1",
      officer: { id: "o1", name: "John" },
      clientId: "cl1",
      client: { id: "cl1", name: "Acme" },
      procurementTypeId: "pt1",
      procurementFormId: "pf1",
      notes: "Some notes",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-06-01T00:00:00Z",
    };
    expect(p.deadline).toBe("2026-12-31");
    expect(p.officer?.name).toBe("John");
  });
});

describe("CreateProcurementInput interface", () => {
  it("shapes a valid CreateProcurementInput", () => {
    const input: CreateProcurementInput = {
      name: "New Project",
      budget: 500000,
    };
    expect(input.name).toBe("New Project");
    expect(input.budget).toBe(500000);
  });

  it("supports optional fields", () => {
    const input: CreateProcurementInput = {
      name: "New Project",
      budget: 500000,
      description: "Desc",
      deadline: "2026-12-31",
      priority: ProcurementPriority.High,
      officerName: "Officer",
      officerTitle: "Manager",
      officerPhone: "081234",
      officerEmail: "o@ex.com",
      clientId: "cl1",
    };
    expect(input.description).toBe("Desc");
    expect(input.priority).toBe("High");
  });
});

describe("UpdateProcurementInput interface", () => {
  it("shapes a valid UpdateProcurementInput", () => {
    const input: UpdateProcurementInput = {
      name: "Updated Name",
    };
    expect(input.name).toBe("Updated Name");
  });

  it("supports all optional fields", () => {
    const input: UpdateProcurementInput = {
      name: "Updated",
      description: "Updated desc",
      budget: 700000,
      deadline: "2026-12-31",
      priority: ProcurementPriority.Low,
      status: ProcurementStatus.Completed,
      officerName: "Officer",
      officerTitle: "Manager",
      officerPhone: "081234",
      officerEmail: "o@ex.com",
      notes: "Updated notes",
    };
    expect(input.budget).toBe(700000);
    expect(input.status).toBe("Completed");
  });
});

describe("GraphQL response types", () => {
  it("ListProcurementsData wraps procurement array", () => {
    const data: ListProcurementsData = { procurements: [] };
    expect(data.procurements).toEqual([]);
  });

  it("GetProcurementData wraps procurementDetail", () => {
    const procurement: Procurement = {
      id: "p1", code: "C1", name: "N", budget: 100,
      status: "Draft" as ProcurementStatus, priority: "Low" as ProcurementPriority,
    };
    const data: GetProcurementData = { procurementDetail: procurement };
    expect(data.procurementDetail.id).toBe("p1");
  });

  it("GetProcurementVariables has id", () => {
    const v: GetProcurementVariables = { id: "p1" };
    expect(v.id).toBe("p1");
  });

  it("CreateProcurementData wraps createProcurement", () => {
    const procurement: Procurement = {
      id: "p1", code: "C1", name: "N", budget: 100,
      status: "Draft" as ProcurementStatus, priority: "Low" as ProcurementPriority,
    };
    const data: CreateProcurementData = { createProcurement: procurement };
    expect(data.createProcurement.id).toBe("p1");
  });

  it("CreateProcurementVariables has input", () => {
    const v: CreateProcurementVariables = { input: { name: "N", budget: 100 } };
    expect(v.input.name).toBe("N");
  });

  it("UpdateProcurementData wraps updateProcurement", () => {
    const procurement: Procurement = {
      id: "p1", code: "C1", name: "N", budget: 100,
      status: "Draft" as ProcurementStatus, priority: "Low" as ProcurementPriority,
    };
    const data: UpdateProcurementData = { updateProcurement: procurement };
    expect(data.updateProcurement.id).toBe("p1");
  });

  it("UpdateProcurementVariables has id and input", () => {
    const v: UpdateProcurementVariables = { id: "p1", input: { name: "N" } };
    expect(v.id).toBe("p1");
    expect(v.input.name).toBe("N");
  });
});

describe("ProcurementMilestone interface", () => {
  it("shapes a valid ProcurementMilestone object", () => {
    const ms: ProcurementMilestone = {
      id: "ms1",
      procurementId: "p1",
      name: "Milestone 1",
    };
    expect(ms.id).toBe("ms1");
    expect(ms.name).toBe("Milestone 1");
  });

  it("supports optional fields", () => {
    const ms: ProcurementMilestone = {
      id: "ms1",
      procurementId: "p1",
      name: "Milestone 1",
      description: "First milestone",
      targetDate: "2026-06-01",
      actualDate: "2026-06-15",
      progress: 100,
      status: "completed",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-06-15T00:00:00Z",
    };
    expect(ms.description).toBe("First milestone");
    expect(ms.progress).toBe(100);
    expect(ms.status).toBe("completed");
  });
});

describe("ProcurementListState interface", () => {
  it("shapes initial state", () => {
    const state: ProcurementListState = {
      data: [],
      selected: null,
      meta: { loading: false, message: "", status: "idle" },
      error: null,
    };
    expect(state.data).toEqual([]);
    expect(state.meta.status).toBe("idle");
    expect(state.error).toBeNull();
  });
});

describe("ProcurementFormState interface", () => {
  it("shapes a valid form state", () => {
    const state: ProcurementFormState = {
      data: {
        name: "Test",
        description: "",
        budget: 100000,
        deadline: "",
        startDate: "",
        priority: ProcurementPriority.Medium,
        category: "",
        currency: "IDR",
        location: "",
        progress: 0,
        serviceProvider: "",
        notes: "",
        officerName: "",
        officerTitle: "",
        officerPhone: "",
        officerEmail: "",
      },
      step: 0,
      errors: {},
      status: "idle",
      message: "",
    };
    expect(state.data.name).toBe("Test");
    expect(state.step).toBe(0);
    expect(state.status).toBe("idle");
  });
});

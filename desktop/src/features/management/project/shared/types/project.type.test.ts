import { describe, it, expect, expectTypeOf } from "vitest";
import type {
  Project,
  ProjectDocument,
  CreateProjectInput,
  UpdateProjectInput,
  AddProjectDocumentInput,
} from "./project.type";

describe("Project interface", () => {
  it("shapes a valid Project with required fields only", () => {
    const project: Project = {
      id: "prj-123",
      code: "PRJ-ABC12345",
      name: "Pembangunan Jembatan",
      budget: 5_000_000_000,
      status: "active",
      priority: "high",
      createdAt: "2026-01-15T00:00:00Z",
      updatedAt: "2026-06-01T00:00:00Z",
    };
    expect(project.id).toBe("prj-123");
    expect(project.code).toBe("PRJ-ABC12345");
    expect(project.name).toBe("Pembangunan Jembatan");
    expect(project.budget).toBe(5_000_000_000);
    expect(project.status).toBe("active");
    expect(project.priority).toBe("high");
    expect(project.createdAt).toBe("2026-01-15T00:00:00Z");
    expect(project.updatedAt).toBe("2026-06-01T00:00:00Z");
  });

  it("shapes a Project with all optional fields", () => {
    const project: Project = {
      id: "prj-456",
      code: "PRJ-DEF45678",
      name: "Pengadaan Server",
      budget: 2_000_000_000,
      status: "draft",
      priority: "medium",
      description: "Pengadaan server untuk data center",
      deadline: "2026-12-31",
      serviceProvider: "PT. Teknologi",
      officerId: "off-001",
      clientId: "cli-001",
      procurementTypeId: "pt-001",
      notes: "Prioritas tinggi",
      createdAt: "2026-03-01T00:00:00Z",
      updatedAt: "2026-03-01T00:00:00Z",
    };
    expect(project.description).toBe("Pengadaan server untuk data center");
    expect(project.deadline).toBe("2026-12-31");
    expect(project.serviceProvider).toBe("PT. Teknologi");
    expect(project.officerId).toBe("off-001");
    expect(project.clientId).toBe("cli-001");
    expect(project.procurementTypeId).toBe("pt-001");
    expect(project.notes).toBe("Prioritas tinggi");
  });

  it("allows optional fields to be null", () => {
    const project: Project = {
      id: "prj-789",
      code: "PRJ-GHI78901",
      name: "Minimal Project",
      budget: 100_000_000,
      status: "completed",
      priority: "low",
      description: null,
      deadline: null,
      serviceProvider: null,
      officerId: null,
      clientId: null,
      procurementTypeId: null,
      notes: null,
      createdAt: "2026-02-01T00:00:00Z",
      updatedAt: "2026-02-01T00:00:00Z",
    };
    expect(project.description).toBeNull();
    expect(project.deadline).toBeNull();
    expect(project.serviceProvider).toBeNull();
    expect(project.officerId).toBeNull();
    expect(project.clientId).toBeNull();
    expect(project.procurementTypeId).toBeNull();
    expect(project.notes).toBeNull();
  });

  it("allows optional fields to be omitted", () => {
    const project: Project = {
      id: "prj-000",
      code: "PRJ-OMIT",
      name: "Omitted Optionals",
      budget: 50_000_000,
      status: "active",
      priority: "medium",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };
    expect(project.description).toBeUndefined();
    expect(project.deadline).toBeUndefined();
    expect(project.serviceProvider).toBeUndefined();
    expect(project.officerId).toBeUndefined();
    expect(project.clientId).toBeUndefined();
    expect(project.procurementTypeId).toBeUndefined();
    expect(project.notes).toBeUndefined();
  });
});

describe("ProjectDocument interface", () => {
  it("shapes a valid ProjectDocument with required fields only", () => {
    const doc: ProjectDocument = {
      id: "doc-123",
      projectId: "prj-123",
      url: "https://cdn.example.com/doc.pdf",
    };
    expect(doc.id).toBe("doc-123");
    expect(doc.projectId).toBe("prj-123");
    expect(doc.url).toBe("https://cdn.example.com/doc.pdf");
  });

  it("shapes a ProjectDocument with all optional fields", () => {
    const doc: ProjectDocument = {
      id: "doc-456",
      projectId: "prj-456",
      url: "https://cdn.example.com/spec.pdf",
      identity: "document-identity-1",
      fileName: "specification.pdf",
      fileSize: 1_048_576,
      mimeType: "application/pdf",
      createdAt: "2026-05-01T00:00:00Z",
    };
    expect(doc.identity).toBe("document-identity-1");
    expect(doc.fileName).toBe("specification.pdf");
    expect(doc.fileSize).toBe(1_048_576);
    expect(doc.mimeType).toBe("application/pdf");
    expect(doc.createdAt).toBe("2026-05-01T00:00:00Z");
  });

  it("allows optional fields to be null", () => {
    const doc: ProjectDocument = {
      id: "doc-789",
      projectId: "prj-789",
      url: "https://cdn.example.com/image.png",
      identity: null,
      fileName: null,
      fileSize: null,
      mimeType: null,
      createdAt: null,
    };
    expect(doc.identity).toBeNull();
    expect(doc.fileName).toBeNull();
    expect(doc.fileSize).toBeNull();
    expect(doc.mimeType).toBeNull();
    expect(doc.createdAt).toBeNull();
  });

  it("allows optional fields to be omitted", () => {
    const doc: ProjectDocument = {
      id: "doc-000",
      projectId: "prj-000",
      url: "https://cdn.example.com/doc.docx",
    };
    expect(doc.identity).toBeUndefined();
    expect(doc.fileName).toBeUndefined();
    expect(doc.fileSize).toBeUndefined();
    expect(doc.mimeType).toBeUndefined();
    expect(doc.createdAt).toBeUndefined();
  });
});

describe("CreateProjectInput interface", () => {
  it("shapes a valid CreateProjectInput with required fields only", () => {
    const input: CreateProjectInput = {
      name: "New Project",
      budget: 500_000_000,
    };
    expect(input.name).toBe("New Project");
    expect(input.budget).toBe(500_000_000);
  });

  it("shapes a CreateProjectInput with all optional fields", () => {
    const input: CreateProjectInput = {
      name: "New Project",
      budget: 500_000_000,
      description: "A new project description",
      deadline: "2026-12-31",
      status: "draft",
      priority: "high",
      serviceProvider: "PT. Provider",
      officerId: "off-001",
      clientId: "cli-001",
      notes: "Some notes",
    };
    expect(input.description).toBe("A new project description");
    expect(input.deadline).toBe("2026-12-31");
    expect(input.status).toBe("draft");
    expect(input.priority).toBe("high");
    expect(input.serviceProvider).toBe("PT. Provider");
    expect(input.officerId).toBe("off-001");
    expect(input.clientId).toBe("cli-001");
    expect(input.notes).toBe("Some notes");
  });

  it("allows optional fields to be null", () => {
    const input: CreateProjectInput = {
      name: "Nullable Project",
      budget: 200_000,
      description: null,
      deadline: null,
      status: null,
      priority: null,
      serviceProvider: null,
      officerId: null,
      clientId: null,
      notes: null,
    };
    expect(input.description).toBeNull();
    expect(input.deadline).toBeNull();
  });

  it("allows optional fields to be omitted", () => {
    const input: CreateProjectInput = {
      name: "Minimal Input",
      budget: 100_000,
    };
    expect(input.description).toBeUndefined();
    expect(input.deadline).toBeUndefined();
    expect(input.status).toBeUndefined();
    expect(input.priority).toBeUndefined();
    expect(input.serviceProvider).toBeUndefined();
    expect(input.officerId).toBeUndefined();
    expect(input.clientId).toBeUndefined();
    expect(input.notes).toBeUndefined();
  });
});

describe("UpdateProjectInput interface", () => {
  it("shapes a valid UpdateProjectInput with one field", () => {
    const input: UpdateProjectInput = {
      name: "Updated Name",
    };
    expect(input.name).toBe("Updated Name");
  });

  it("shapes an UpdateProjectInput with all fields", () => {
    const input: UpdateProjectInput = {
      name: "Updated Name",
      description: "Updated description",
      budget: 700_000_000,
      deadline: "2026-12-31",
      status: "active",
      priority: "high",
      serviceProvider: "PT. Updated",
      notes: "Updated notes",
    };
    expect(input.name).toBe("Updated Name");
    expect(input.description).toBe("Updated description");
    expect(input.budget).toBe(700_000_000);
    expect(input.deadline).toBe("2026-12-31");
    expect(input.status).toBe("active");
    expect(input.priority).toBe("high");
    expect(input.serviceProvider).toBe("PT. Updated");
    expect(input.notes).toBe("Updated notes");
  });

  it("allows all fields to be null", () => {
    const input: UpdateProjectInput = {
      name: null,
      description: null,
      budget: null,
      deadline: null,
      status: null,
      priority: null,
      serviceProvider: null,
      notes: null,
    };
    expect(input.name).toBeNull();
    expect(input.description).toBeNull();
    expect(input.budget).toBeNull();
    expect(input.deadline).toBeNull();
    expect(input.status).toBeNull();
    expect(input.priority).toBeNull();
    expect(input.serviceProvider).toBeNull();
    expect(input.notes).toBeNull();
  });

  it("allows all fields to be omitted (empty payload)", () => {
    const input: UpdateProjectInput = {};
    expect(input.name).toBeUndefined();
    expect(input.description).toBeUndefined();
    expect(input.budget).toBeUndefined();
    expect(input.deadline).toBeUndefined();
    expect(input.status).toBeUndefined();
    expect(input.priority).toBeUndefined();
    expect(input.serviceProvider).toBeUndefined();
    expect(input.notes).toBeUndefined();
  });
});

describe("AddProjectDocumentInput interface", () => {
  it("shapes a valid AddProjectDocumentInput with required fields only", () => {
    const input: AddProjectDocumentInput = {
      url: "https://cdn.example.com/doc.pdf",
    };
    expect(input.url).toBe("https://cdn.example.com/doc.pdf");
  });

  it("shapes an AddProjectDocumentInput with all optional fields", () => {
    const input: AddProjectDocumentInput = {
      url: "https://cdn.example.com/doc.pdf",
      identity: "doc-identity-1",
      fileName: "document.pdf",
      fileSize: 2_097_152,
      mimeType: "application/pdf",
    };
    expect(input.identity).toBe("doc-identity-1");
    expect(input.fileName).toBe("document.pdf");
    expect(input.fileSize).toBe(2_097_152);
    expect(input.mimeType).toBe("application/pdf");
  });

  it("allows optional fields to be null", () => {
    const input: AddProjectDocumentInput = {
      url: "https://cdn.example.com/image.jpg",
      identity: null,
      fileName: null,
      fileSize: null,
      mimeType: null,
    };
    expect(input.identity).toBeNull();
    expect(input.fileName).toBeNull();
    expect(input.fileSize).toBeNull();
    expect(input.mimeType).toBeNull();
  });

  it("allows optional fields to be omitted", () => {
    const input: AddProjectDocumentInput = {
      url: "https://cdn.example.com/doc.docx",
    };
    expect(input.identity).toBeUndefined();
    expect(input.fileName).toBeUndefined();
    expect(input.fileSize).toBeUndefined();
    expect(input.mimeType).toBeUndefined();
  });
});

describe("Type-level structural checks", () => {
  it("Project matches expected structure", () => {
    expectTypeOf<Project>().toEqualTypeOf<{
      id: string;
      code: string;
      name: string;
      description?: string | null;
      budget: number;
      deadline?: string | null;
      status: string;
      priority: string;
      serviceProvider?: string | null;
      officerId?: string | null;
      clientId?: string | null;
      procurementTypeId?: string | null;
      notes?: string | null;
      createdAt: string;
      updatedAt: string;
    }>();
  });

  it("ProjectDocument matches expected structure", () => {
    expectTypeOf<ProjectDocument>().toEqualTypeOf<{
      id: string;
      projectId: string;
      identity?: string | null;
      url: string;
      fileName?: string | null;
      fileSize?: number | null;
      mimeType?: string | null;
      createdAt?: string | null;
    }>();
  });

  it("CreateProjectInput matches expected structure", () => {
    expectTypeOf<CreateProjectInput>().toEqualTypeOf<{
      name: string;
      description?: string | null;
      budget: number;
      deadline?: string | null;
      status?: string | null;
      priority?: string | null;
      serviceProvider?: string | null;
      officerId?: string | null;
      clientId?: string | null;
      notes?: string | null;
    }>();
  });

  it("UpdateProjectInput matches expected structure", () => {
    expectTypeOf<UpdateProjectInput>().toEqualTypeOf<{
      name?: string | null;
      description?: string | null | undefined;
      budget?: number | null;
      deadline?: string | null | undefined;
      status?: string | null;
      priority?: string | null;
      serviceProvider?: string | null | undefined;
      notes?: string | null | undefined;
    }>();
  });

  it("AddProjectDocumentInput matches expected structure", () => {
    expectTypeOf<AddProjectDocumentInput>().toEqualTypeOf<{
      identity?: string | null;
      url: string;
      fileName?: string | null;
      fileSize?: number | null;
      mimeType?: string | null;
    }>();
  });
});

describe("All interface exports are importable", () => {
  it("satisfies all shapes at runtime", () => {
    const project: Project = {
      id: "prj-all",
      code: "PRJ-ALL001",
      name: "All Exports",
      budget: 1_000_000,
      status: "active",
      priority: "medium",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };

    const doc: ProjectDocument = {
      id: "doc-all",
      projectId: "prj-all",
      url: "https://cdn.example.com/all.pdf",
    };

    const createInput: CreateProjectInput = {
      name: "Create Test",
      budget: 500_000,
    };

    const updateInput: UpdateProjectInput = {
      name: "Update Test",
    };

    const addDocInput: AddProjectDocumentInput = {
      url: "https://cdn.example.com/new.pdf",
    };

    expect(project.name).toBe("All Exports");
    expect(doc.projectId).toBe("prj-all");
    expect(createInput.budget).toBe(500_000);
    expect(updateInput.name).toBe("Update Test");
    expect(addDocInput.url).toContain("cdn.example.com");
  });
});

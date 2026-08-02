import { describe, it, expect } from "vitest";

// Types as defined in the module
interface Project {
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
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProjectDocument {
  id: string;
  projectId: string;
  identity?: string | null;
  url: string;
  fileName?: string | null;
  fileSize?: number | null;
  mimeType?: string | null;
  isPinned: boolean;
  shareToken?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

describe("Project types", () => {
  it("creates a valid Project with required fields", () => {
    const project: Project = {
      id: "prj-123",
      code: "PRJ-ABC12345",
      name: "Pembangunan Jembatan",
      budget: 5000000000,
      status: "active",
      priority: "high",
      createdAt: "2026-01-15T00:00:00Z",
      updatedAt: "2026-06-01T00:00:00Z",
    };
    expect(project.id).toBe("prj-123");
    expect(project.code).toMatch(/^PRJ-/);
    expect(project.name).toBeTruthy();
    expect(project.budget).toBeGreaterThan(0);
    expect(["draft", "active", "completed", "cancelled"]).toContain(project.status);
    expect(["low", "medium", "high"]).toContain(project.priority);
  });

  it("creates a Project with optional fields", () => {
    const project: Project = {
      id: "prj-456",
      code: "PRJ-DEF45678",
      name: "Pengadaan Server",
      budget: 2000000000,
      status: "draft",
      priority: "medium",
      description: "Pengadaan server untuk data center",
      deadline: "2026-12-31",
      serviceProvider: "PT. Teknologi",
      officerId: "off-001",
      clientId: "cli-001",
      notes: "Prioritas tinggi",
      createdAt: "2026-03-01T00:00:00Z",
      updatedAt: "2026-03-01T00:00:00Z",
    };
    expect(project.description).toBe("Pengadaan server untuk data center");
    expect(project.deadline).toBe("2026-12-31");
    expect(project.serviceProvider).toBe("PT. Teknologi");
    expect(project.notes).toBe("Prioritas tinggi");
  });

  it("creates a valid ProjectDocument", () => {
    const doc: ProjectDocument = {
      id: "doc-123",
      projectId: "prj-123",
      url: "https://cdn.example.com/doc.pdf",
      fileName: "specification.pdf",
      fileSize: 1048576,
      mimeType: "application/pdf",
      isPinned: false,
      createdAt: "2026-05-01T00:00:00Z",
      updatedAt: "2026-05-01T00:00:00Z",
    };
    expect(doc.fileName).toBe("specification.pdf");
    expect(doc.isPinned).toBe(false);
    expect(doc.mimeType).toBe("application/pdf");
  });

  it("creates a pinned document", () => {
    const doc: ProjectDocument = {
      id: "doc-456",
      projectId: "prj-123",
      url: "https://cdn.example.com/important.pdf",
      fileName: "important.pdf",
      fileSize: 2048,
      mimeType: "application/pdf",
      isPinned: true,
    };
    expect(doc.isPinned).toBe(true);
  });

  it("creates a shared document with share token", () => {
    const doc: ProjectDocument = {
      id: "doc-shared",
      projectId: "prj-789",
      url: "https://cdn.example.com/shared.pdf",
      fileName: "shared.pdf",
      fileSize: 512,
      mimeType: "application/pdf",
      isPinned: false,
      shareToken: "abc123def456",
    };
    expect(doc.shareToken).toBeTruthy();
    expect(doc.shareToken!.length).toBeGreaterThan(0);
  });

  it("project supports all status values", () => {
    const statuses = ["draft", "active", "completed", "cancelled"];
    for (const status of statuses) {
      const project: Project = {
        id: `prj-${status}`,
        code: `PRJ-${status.toUpperCase()}`,
        name: `Project ${status}`,
        budget: 1000000,
        status,
        priority: "medium",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      };
      expect(project.status).toBe(status);
    }
  });

  it("project supports all priority values", () => {
    const priorities = ["low", "medium", "high"];
    for (const priority of priorities) {
      const project: Project = {
        id: `prj-${priority}`,
        code: `PRJ-${priority.toUpperCase()}`,
        name: `Project ${priority}`,
        budget: 1000000,
        status: "active",
        priority,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      };
      expect(project.priority).toBe(priority);
    }
  });
});

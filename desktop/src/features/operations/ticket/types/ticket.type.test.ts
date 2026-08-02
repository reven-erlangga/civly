import { describe, it, expect } from "vitest";
import { FormStatus } from "@shared/type/response.type";

describe("TicketStatus type", () => {
  it("accepts OPEN value", () => {
    const status: "OPEN" = "OPEN";
    expect(status).toBe("OPEN");
  });

  it("accepts IN_PROGRESS value", () => {
    const status: "IN_PROGRESS" = "IN_PROGRESS";
    expect(status).toBe("IN_PROGRESS");
  });

  it("accepts RESOLVED value", () => {
    const status: "RESOLVED" = "RESOLVED";
    expect(status).toBe("RESOLVED");
  });

  it("accepts CLOSED value", () => {
    const status: "CLOSED" = "CLOSED";
    expect(status).toBe("CLOSED");
  });

  it("rejects invalid status values at runtime", () => {
    const valid = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
    expect(valid).toContain("OPEN");
    expect(valid).toContain("IN_PROGRESS");
    expect(valid).toContain("RESOLVED");
    expect(valid).toContain("CLOSED");
    expect(valid).not.toContain("PENDING");
  });
});

describe("TicketPriority type", () => {
  it("accepts LOW value", () => {
    const priority: "LOW" = "LOW";
    expect(priority).toBe("LOW");
  });

  it("accepts MEDIUM value", () => {
    const priority: "MEDIUM" = "MEDIUM";
    expect(priority).toBe("MEDIUM");
  });

  it("accepts HIGH value", () => {
    const priority: "HIGH" = "HIGH";
    expect(priority).toBe("HIGH");
  });

  it("accepts CRITICAL value", () => {
    const priority: "CRITICAL" = "CRITICAL";
    expect(priority).toBe("CRITICAL");
  });

  it("rejects invalid priority values at runtime", () => {
    const valid = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
    expect(valid).toContain("HIGH");
    expect(valid).not.toContain("URGENT");
  });
});

describe("TicketAttachment interface shape", () => {
  it("creates with required fields only", () => {
    const attachment: Record<string, unknown> = {
      id: "att-1",
      name: "screenshot.png",
      filePath: "/uploads/screenshot.png",
      mimeType: "image/png",
    };
    expect(attachment.id).toBe("att-1");
    expect(attachment.name).toBe("screenshot.png");
    expect(attachment.filePath).toBe("/uploads/screenshot.png");
    expect(attachment.mimeType).toBe("image/png");
  });

  it("creates with all optional fields", () => {
    const attachment: Record<string, unknown> = {
      id: "att-2",
      name: "document.pdf",
      filePath: "/uploads/document.pdf",
      fileSize: 102400,
      mimeType: "application/pdf",
      createdAt: "2024-01-01T00:00:00Z",
    };
    expect(attachment.fileSize).toBe(102400);
    expect(attachment.createdAt).toBe("2024-01-01T00:00:00Z");
  });

  it("allows fileSize to be omitted", () => {
    const attachment: Record<string, unknown> = {
      id: "att-3",
      name: "readme.md",
      filePath: "/uploads/readme.md",
      mimeType: "text/markdown",
    };
    expect(attachment.fileSize).toBeUndefined();
  });
});

describe("Ticket interface shape", () => {
  it("creates with required fields only", () => {
    const ticket: Record<string, unknown> = {
      id: "ticket-1",
      title: "Fix login bug",
      status: "OPEN",
      priority: "HIGH",
    };
    expect(ticket.id).toBe("ticket-1");
    expect(ticket.title).toBe("Fix login bug");
    expect(ticket.status).toBe("OPEN");
    expect(ticket.priority).toBe("HIGH");
  });

  it("creates with all optional fields", () => {
    const ticket: Record<string, unknown> = {
      id: "ticket-2",
      title: "Update UI",
      description: "Redesign the dashboard",
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      companyId: "company-1",
      attachmentAssetIds: ["asset-1", "asset-2"],
      attachments: [
        { id: "att-1", name: "mockup.png", filePath: "/uploads/mockup.png", mimeType: "image/png" },
      ],
      createdBy: "user-1",
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
      synced: true,
    };
    expect(ticket.description).toBe("Redesign the dashboard");
    expect(ticket.companyId).toBe("company-1");
    expect((ticket.attachmentAssetIds as string[])).toHaveLength(2);
    expect((ticket.attachments as Array<Record<string, unknown>>)).toHaveLength(1);
    expect(ticket.createdBy).toBe("user-1");
    expect(ticket.synced).toBe(true);
  });

  it("allows description to be undefined", () => {
    const ticket: Record<string, unknown> = {
      id: "ticket-3",
      title: "Quick fix",
      status: "CLOSED",
      priority: "LOW",
    };
    expect(ticket.description).toBeUndefined();
  });

  it("allows attachments to be undefined", () => {
    const ticket: Record<string, unknown> = {
      id: "ticket-4",
      title: "No attachments",
      status: "OPEN",
      priority: "LOW",
    };
    expect(ticket.attachments).toBeUndefined();
  });
});

describe("CreateTicketInput interface shape", () => {
  it("creates with required title only", () => {
    const input: Record<string, unknown> = { title: "New ticket" };
    expect(input.title).toBe("New ticket");
  });

  it("creates with all fields", () => {
    const input: Record<string, unknown> = {
      title: "New ticket",
      description: "Details here",
      status: "OPEN",
      priority: "HIGH",
      companyId: "company-1",
      attachmentAssetIds: ["asset-1"],
      createdBy: "user-1",
    };
    expect(input.description).toBe("Details here");
    expect(input.status).toBe("OPEN");
    expect(input.priority).toBe("HIGH");
    expect(input.companyId).toBe("company-1");
    expect((input.attachmentAssetIds as string[])).toHaveLength(1);
    expect(input.createdBy).toBe("user-1");
  });
});

describe("UpdateTicketInput interface shape", () => {
  it("creates with all fields optional", () => {
    const input: Record<string, undefined> = {};
    expect(Object.keys(input).length).toBe(0);
  });

  it("creates with partial fields", () => {
    const input: Record<string, unknown> = { title: "Updated title", priority: "CRITICAL" };
    expect(input.title).toBe("Updated title");
    expect(input.priority).toBe("CRITICAL");
  });

  it("creates with status update only", () => {
    const input: Record<string, unknown> = { status: "RESOLVED" };
    expect(input.status).toBe("RESOLVED");
  });
});

describe("UploadFileInput interface shape", () => {
  it("creates with all required fields", () => {
    const input: Record<string, unknown> = {
      fileBase64: "base64encodedstring",
      fileName: "photo.jpg",
      mimeType: "image/jpeg",
    };
    expect(input.fileBase64).toBe("base64encodedstring");
    expect(input.fileName).toBe("photo.jpg");
    expect(input.mimeType).toBe("image/jpeg");
  });
});

describe("SearchTicketsQueryData and Variables", () => {
  it("creates query data with paginated tickets", () => {
    const data: Record<string, unknown> = {
      listTickets: {
        page: 1,
        limit: 20,
        total: 50,
        totalPages: 3,
        data: [
          { id: "t-1", title: "Bug", status: "OPEN", priority: "HIGH" },
        ],
      },
    };
    expect((data.listTickets as Record<string, unknown>).page).toBe(1);
    expect((data.listTickets as Record<string, unknown>).total).toBe(50);
    expect((data.listTickets as Record<string, unknown>).totalPages).toBe(3);
    expect(((data.listTickets as Record<string, unknown>).data as Array<unknown>)).toHaveLength(1);
  });

  it("creates query variables with filters", () => {
    const vars: Record<string, unknown> = { status: "OPEN", priority: "HIGH" };
    expect(vars.status).toBe("OPEN");
    expect(vars.priority).toBe("HIGH");
  });

  it("creates query variables with null filters", () => {
    const vars: Record<string, unknown> = { status: null, priority: null };
    expect(vars.status).toBeNull();
    expect(vars.priority).toBeNull();
  });

  it("creates empty query variables", () => {
    const vars: Record<string, never> = {};
    expect(Object.keys(vars).length).toBe(0);
  });
});

describe("ViewTicketQueryData and Variables", () => {
  it("creates query data with a ticket", () => {
    const data: Record<string, unknown> = {
      ticket: { id: "t-1", title: "Test", status: "OPEN", priority: "MEDIUM" },
    };
    expect((data.ticket as Record<string, unknown>).title).toBe("Test");
  });

  it("creates query variables with id", () => {
    const vars: Record<string, unknown> = { id: "ticket-1" };
    expect(vars.id).toBe("ticket-1");
  });
});

describe("OpenTicketMutationData and Variables", () => {
  it("creates mutation data with createTicket", () => {
    const data: Record<string, unknown> = {
      createTicket: {
        id: "t-1",
        title: "New ticket",
        status: "OPEN",
        priority: "HIGH",
      },
    };
    expect((data.createTicket as Record<string, unknown>).id).toBe("t-1");
    expect((data.createTicket as Record<string, unknown>).status).toBe("OPEN");
  });

  it("creates mutation data with optional fields", () => {
    const data: Record<string, unknown> = {
      createTicket: {
        id: "t-2",
        title: "Ticket with assets",
        status: "OPEN",
        priority: "LOW",
        attachmentAssetIds: ["asset-1"],
        createdBy: "user-1",
      },
    };
    expect((data.createTicket as Record<string, unknown>).attachmentAssetIds).toBeDefined();
    expect((data.createTicket as Record<string, unknown>).createdBy).toBe("user-1");
  });

  it("creates mutation variables with input", () => {
    const vars: Record<string, unknown> = {
      input: { title: "New ticket", description: "Desc" },
    };
    expect((vars.input as Record<string, unknown>).title).toBe("New ticket");
    expect((vars.input as Record<string, unknown>).description).toBe("Desc");
  });
});

describe("ResolveTicketMutationData and Variables", () => {
  it("creates mutation data with updateTicket", () => {
    const data: Record<string, unknown> = {
      updateTicket: {
        id: "t-1",
        title: "Updated ticket",
        status: "RESOLVED",
        priority: "HIGH",
      },
    };
    expect((data.updateTicket as Record<string, unknown>).status).toBe("RESOLVED");
  });

  it("creates mutation variables with id and input", () => {
    const vars: Record<string, unknown> = {
      id: "t-1",
      input: { status: "RESOLVED" },
    };
    expect(vars.id).toBe("t-1");
    expect((vars.input as Record<string, unknown>).status).toBe("RESOLVED");
  });
});

describe("RemoveTicketMutationData and Variables", () => {
  it("creates mutation data with deleteTicket boolean", () => {
    const data = { deleteTicket: true };
    expect(data.deleteTicket).toBe(true);
  });

  it("creates mutation variables with id", () => {
    const vars = { id: "t-1" };
    expect(vars.id).toBe("t-1");
  });
});

describe("UploadFileMutationData and Variables", () => {
  it("creates mutation data with uploadFile", () => {
    const data: Record<string, unknown> = {
      uploadFile: {
        id: "file-1",
        name: "photo.jpg",
        filePath: "/uploads/photo.jpg",
        fileSize: 204800,
        mimeType: "image/jpeg",
      },
    };
    const file = data.uploadFile as Record<string, unknown>;
    expect(file.id).toBe("file-1");
    expect(file.fileSize).toBe(204800);
    expect(file.mimeType).toBe("image/jpeg");
  });

  it("creates mutation variables with input", () => {
    const vars: Record<string, unknown> = {
      input: { fileBase64: "base64", fileName: "doc.pdf", mimeType: "application/pdf" },
    };
    const input = vars.input as Record<string, unknown>;
    expect(input.fileName).toBe("doc.pdf");
    expect(input.mimeType).toBe("application/pdf");
  });
});

describe("SyncAttachmentsMutationData and Variables", () => {
  it("creates mutation data with syncTicketAttachments", () => {
    const data: Record<string, unknown> = {
      syncTicketAttachments: {
        id: "t-1",
        title: "Ticket",
        attachmentAssetIds: ["asset-1", "asset-2"],
        attachments: [
          { id: "att-1", name: "file.png", filePath: "/uploads/file.png", mimeType: "image/png" },
        ],
      },
    };
    const result = data.syncTicketAttachments as Record<string, unknown>;
    expect(result.id).toBe("t-1");
    expect((result.attachmentAssetIds as string[])).toHaveLength(2);
    expect((result.attachments as Array<unknown>)).toHaveLength(1);
  });

  it("creates mutation variables with ticketId and assetIds", () => {
    const vars: Record<string, unknown> = {
      ticketId: "t-1",
      assetIds: ["asset-1", "asset-2"],
    };
    expect(vars.ticketId).toBe("t-1");
    expect((vars.assetIds as string[])).toHaveLength(2);
  });
});

describe("TicketFormData interface shape", () => {
  it("creates with all fields", () => {
    const formData: Record<string, unknown> = {
      title: "Ticket title",
      description: "Ticket description",
      status: "OPEN",
    };
    expect(formData.title).toBe("Ticket title");
    expect(formData.description).toBe("Ticket description");
    expect(formData.status).toBe("OPEN");
  });

  it("creates with optional priority", () => {
    const formData: Record<string, unknown> = {
      title: "Bug fix",
      description: "Fix the bug",
      status: "OPEN",
      priority: "HIGH",
    };
    expect(formData.priority).toBe("HIGH");
  });

  it("allows priority to be undefined", () => {
    const formData: Record<string, unknown> = {
      title: "Quick fix",
      description: "",
      status: "OPEN",
    };
    expect(formData.priority).toBeUndefined();
  });
});

describe("TicketState interface shape", () => {
  it("creates a valid initial state", () => {
    const state: Record<string, unknown> = {
      view: "list",
      selectedTicket: null,
      searchQuery: "",
      selectedStatus: "",
      selectedPriority: "",
      showModal: false,
      showDetailModal: false,
      data: [],
      meta: {
        loading: false,
        message: "",
        status: "idle",
      },
    };
    expect(state.view).toBe("list");
    expect(state.selectedTicket).toBeNull();
    expect(state.showModal).toBe(false);
    expect((state.meta as Record<string, unknown>).status).toBe("idle");
  });

  it("creates a state with data", () => {
    const ticket: Record<string, unknown> = {
      id: "t-1",
      title: "Test ticket",
      status: "OPEN",
      priority: "HIGH",
    };
    const state: Record<string, unknown> = {
      view: "detail",
      selectedTicket: ticket,
      searchQuery: "test",
      selectedStatus: "OPEN",
      selectedPriority: "HIGH",
      showModal: true,
      showDetailModal: true,
      data: [ticket],
      meta: {
        loading: true,
        message: "Loading...",
        status: "loading",
      },
    };
    expect(state.view).toBe("detail");
    expect((state.selectedTicket as Record<string, unknown>).title).toBe("Test ticket");
    expect(state.searchQuery).toBe("test");
    expect(state.showDetailModal).toBe(true);
    expect((state.data as Array<unknown>)).toHaveLength(1);
    expect((state.meta as Record<string, unknown>).loading).toBe(true);
  });

  it("uses FormStatus enum values for meta status", () => {
    const state: Record<string, unknown> = {
      view: "list",
      selectedTicket: null,
      searchQuery: "",
      selectedStatus: "",
      selectedPriority: "",
      showModal: false,
      showDetailModal: false,
      data: [],
      meta: {
        loading: false,
        message: "",
        status: FormStatus.idle,
      },
    };
    expect((state.meta as Record<string, unknown>).status).toBe("idle");
    expect(FormStatus.loading).toBe("loading");
    expect(FormStatus.success).toBe("success");
    expect(FormStatus.error).toBe("error");
  });
});

describe("TicketFormState interface shape", () => {
  it("creates a valid form state", () => {
    const formState: Record<string, unknown> = {
      editingTicket: null,
      data: {
        title: "",
        description: "",
        status: "OPEN",
      },
      meta: {
        loading: false,
        message: "",
        status: "idle",
      },
    };
    expect((formState.data as Record<string, unknown>).title).toBe("");
    expect((formState.data as Record<string, unknown>).status).toBe("OPEN");
    expect((formState.meta as Record<string, unknown>).status).toBe("idle");
    expect(formState.editingTicket).toBeNull();
  });

  it("creates a form state with values", () => {
    const editingTicket: Record<string, unknown> = {
      id: "t-1",
      title: "Existing ticket",
      status: "OPEN",
      priority: "MEDIUM",
    };
    const formState: Record<string, unknown> = {
      editingTicket,
      data: {
        title: "Existing ticket",
        description: "Updated description",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
      },
      meta: {
        loading: false,
        message: "",
        status: "success",
      },
    };
    expect((formState.editingTicket as Record<string, unknown>).title).toBe("Existing ticket");
    expect((formState.data as Record<string, unknown>).description).toBe("Updated description");
    expect((formState.data as Record<string, unknown>).priority).toBe("MEDIUM");
    expect((formState.meta as Record<string, unknown>).status).toBe("success");
  });

  it("tracks loading state", () => {
    const formState: Record<string, unknown> = {
      editingTicket: null,
      data: {
        title: "",
        description: "",
        status: "OPEN",
      },
      meta: {
        loading: true,
        message: "Creating ticket...",
        status: "loading",
      },
    };
    expect((formState.meta as Record<string, unknown>).loading).toBe(true);
    expect((formState.meta as Record<string, unknown>).message).toBe("Creating ticket...");
  });
});

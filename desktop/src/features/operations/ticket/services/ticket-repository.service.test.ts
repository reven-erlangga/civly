import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ApolloClient } from "@apollo/client/core";

// Mock external dependencies
vi.mock("../../../../shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: vi.fn(),
}));

const mockSyncMutation = vi.hoisted(() => vi.fn());
const mockEnqueueAndSync = vi.hoisted(() => vi.fn());

vi.mock("../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: vi.fn((url: string) => url + "/graphql"),
  getDeviceHeaders: vi.fn(() => Promise.resolve({ "device-id": "test-device", "X-Fingerprint": "fp-test" })),
  syncMutation: (...args: any[]) => mockSyncMutation(...args),
  registerSyncMutation: vi.fn(),
  enqueueAndSync: (...args: any[]) => mockEnqueueAndSync(...args),
}));

import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import {
  fetchTickets,
  fetchTicketDetail,
  createTicket,
  updateTicket,
  deleteTicket,
  uploadFile,
  syncTicketAttachments,
} from "./ticket-repository.service";

function makeTicket(overrides = {}) {
  return {
    id: "1",
    title: "Test Ticket",
    status: "OPEN",
    priority: "MEDIUM",
    attachmentAssetIds: [],
    createdBy: "user-1",
    ...overrides,
  };
}

function makeTicketDetail(overrides = {}) {
  return {
    id: "1",
    title: "Test Ticket",
    description: "A test ticket description",
    status: "OPEN",
    priority: "MEDIUM",
    attachmentAssetIds: [],
    attachments: [],
    createdBy: "user-1",
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("fetchTickets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchTickets("");
    expect(result).toEqual([]);
  });

  it("returns empty array when serverUrl is null", async () => {
    const result = await fetchTickets(null as unknown as string);
    expect(result).toEqual([]);
  });

  it("returns tickets from query result", async () => {
    const mockTickets = [makeTicket()];
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { listTickets: { data: mockTickets } },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchTickets("http://localhost:8000");
    expect(result).toEqual(mockTickets);
  });

  it("returns empty array when data is undefined", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: undefined }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchTickets("http://localhost:8000");
    expect(result).toEqual([]);
  });

  it("returns empty array when listTickets is missing", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: {} }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchTickets("http://localhost:8000");
    expect(result).toEqual([]);
  });

  it("uses network-only fetch policy", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { listTickets: { data: [] } } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchTickets("http://localhost:8000");
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" }),
    );
  });

  it("passes status filter when status is provided and not 'All'", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { listTickets: { data: [] } } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchTickets("http://localhost:8000", "OPEN");
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: expect.objectContaining({ status: "OPEN" }),
      }),
    );
  });

  it("omits status filter when status is 'All'", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { listTickets: { data: [] } } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchTickets("http://localhost:8000", "All");
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {},
      }),
    );
  });

  it("omits priority filter when priority is 'All'", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { listTickets: { data: [] } } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchTickets("http://localhost:8000", undefined, "All");
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {},
      }),
    );
  });

  it("passes priority filter when priority is provided", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { listTickets: { data: [] } } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchTickets("http://localhost:8000", undefined, "HIGH");
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: expect.objectContaining({ priority: "HIGH" }),
      }),
    );
  });

  it("re-throws errors", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("GraphQL error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchTickets("http://localhost:8000")).rejects.toThrow("GraphQL error");
  });

  it("handles non-Error thrown values", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue("string error"),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchTickets("http://localhost:8000")).rejects.toThrow("string error");
  });
});

describe("fetchTicketDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(fetchTicketDetail("", "1")).rejects.toThrow("URL Server dan ID Tiket wajib diisi.");
  });

  it("throws when id is empty", async () => {
    await expect(fetchTicketDetail("http://localhost:8000", "")).rejects.toThrow("URL Server dan ID Tiket wajib diisi.");
  });

  it("returns ticket from query result", async () => {
    const mockTicket = makeTicketDetail();
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { ticket: mockTicket },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchTicketDetail("http://localhost:8000", "1");
    expect(result).toEqual(mockTicket);
  });

  it("throws Ticket tidak ditemukan when ticket is null", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { ticket: null },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchTicketDetail("http://localhost:8000", "1")).rejects.toThrow("Ticket tidak ditemukan.");
  });

  it("throws Ticket tidak ditemukan when data is undefined", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: undefined,
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchTicketDetail("http://localhost:8000", "1")).rejects.toThrow("Ticket tidak ditemukan.");
  });

  it("re-throws errors", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("GraphQL error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchTicketDetail("http://localhost:8000", "1")).rejects.toThrow("GraphQL error");
  });

  it("handles non-Error thrown values", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue("string error"),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchTicketDetail("http://localhost:8000", "1")).rejects.toThrow("string error");
  });
});

describe("createTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(createTicket("", { title: "Ticket" })).rejects.toThrow("URL Server wajib diisi.");
  });

  it("returns created ticket from syncMutation on success", async () => {
    const createdTicket = makeTicket();
    mockSyncMutation.mockResolvedValue({ data: { createTicket: createdTicket } });

    const result = await createTicket("http://localhost:8000", {
      title: "Ticket",
    });

    expect(result).toEqual(createdTicket);
    expect(mockSyncMutation).toHaveBeenCalled();
  });

  it("falls back to Apollo mutation when syncMutation returns no data", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const createdTicket = makeTicket();
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { createTicket: createdTicket },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await createTicket("http://localhost:8000", {
      title: "Ticket",
    });

    expect(result).toEqual(createdTicket);
    expect(mockClient.mutate).toHaveBeenCalled();
  });

  it("throws when Apollo mutation returns no data", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { createTicket: null },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      createTicket("http://localhost:8000", { title: "Ticket" }),
    ).rejects.toThrow("Gagal membuat ticket, data response kosong.");
  });

  it("re-throws Apollo mutation errors", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("Network error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      createTicket("http://localhost:8000", { title: "Ticket" }),
    ).rejects.toThrow("Network error");
  });
});

describe("updateTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(updateTicket("", "1", { title: "Updated" })).rejects.toThrow("URL Server dan ID Tiket wajib diisi.");
  });

  it("throws when id is empty", async () => {
    await expect(updateTicket("http://localhost:8000", "", { title: "Updated" })).rejects.toThrow("URL Server dan ID Tiket wajib diisi.");
  });

  it("returns updated ticket from syncMutation on success", async () => {
    const updatedTicket = makeTicket({ title: "Updated" });
    mockSyncMutation.mockResolvedValue({ data: { updateTicket: updatedTicket } });

    const result = await updateTicket("http://localhost:8000", "1", { title: "Updated" });
    expect(result).toEqual(updatedTicket);
  });

  it("falls back to Apollo mutation when syncMutation returns no data", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const updatedTicket = makeTicket({ title: "Updated" });
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { updateTicket: updatedTicket },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await updateTicket("http://localhost:8000", "1", { title: "Updated" });
    expect(result).toEqual(updatedTicket);
  });

  it("throws when Apollo mutation returns no data", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { updateTicket: null },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      updateTicket("http://localhost:8000", "1", { title: "Updated" }),
    ).rejects.toThrow("Gagal memperbarui ticket.");
  });

  it("re-throws Apollo mutation errors", async () => {
    mockSyncMutation.mockResolvedValue({ data: null });

    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("Network error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      updateTicket("http://localhost:8000", "1", { title: "Updated" }),
    ).rejects.toThrow("Network error");
  });
});

describe("deleteTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(deleteTicket("", "1")).rejects.toThrow("URL Server dan ID Tiket wajib diisi.");
  });

  it("throws when id is empty", async () => {
    await expect(deleteTicket("http://localhost:8000", "")).rejects.toThrow("URL Server dan ID Tiket wajib diisi.");
  });

  it("enqueues delete locally and returns true from Apollo mutation", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { deleteTicket: true },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteTicket("http://localhost:8000", "1");
    expect(result).toBe(true);
    expect(mockEnqueueAndSync).toHaveBeenCalledWith("ticket", "delete", { id: "1" }, "http://localhost:8000");
  });

  it("returns true even when Apollo mutation fails (best-effort)", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);

    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("Server offline")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteTicket("http://localhost:8000", "1");
    expect(result).toBe(true);
  });

  it("returns true when Apollo mutation returns null data (best-effort)", async () => {
    mockEnqueueAndSync.mockResolvedValue(undefined);

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({ data: { deleteTicket: null } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteTicket("http://localhost:8000", "1");
    expect(result).toBe(true);
  });
});

describe("uploadFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(uploadFile("", { fileBase64: "data", fileName: "test.png", mimeType: "image/png" })).rejects.toThrow("URL Server wajib diisi.");
  });

  it("returns uploaded file from Apollo mutation", async () => {
    const mockFile = { id: "file-1", name: "test.png", filePath: "/uploads/test.png", fileSize: 1024, mimeType: "image/png" };
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { uploadFile: mockFile },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await uploadFile("http://localhost:8000", { fileBase64: "data", fileName: "test.png", mimeType: "image/png" });
    expect(result).toEqual(mockFile);
  });

  it("throws when Apollo mutation returns no data", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { uploadFile: null },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      uploadFile("http://localhost:8000", { fileBase64: "data", fileName: "test.png", mimeType: "image/png" }),
    ).rejects.toThrow("Gagal mengunggah berkas.");
  });

  it("re-throws Apollo mutation errors", async () => {
    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("Network error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      uploadFile("http://localhost:8000", { fileBase64: "data", fileName: "test.png", mimeType: "image/png" }),
    ).rejects.toThrow("Network error");
  });

  it("handles non-Error thrown values", async () => {
    const mockClient = {
      mutate: vi.fn().mockRejectedValue("string error"),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      uploadFile("http://localhost:8000", { fileBase64: "data", fileName: "test.png", mimeType: "image/png" }),
    ).rejects.toThrow("string error");
  });
});

describe("syncTicketAttachments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(syncTicketAttachments("", "1", ["asset-1"])).rejects.toThrow("URL Server dan ID Tiket wajib diisi.");
  });

  it("throws when ticketId is empty", async () => {
    await expect(syncTicketAttachments("http://localhost:8000", "", ["asset-1"])).rejects.toThrow("URL Server dan ID Tiket wajib diisi.");
  });

  it("returns sync result from Apollo mutation", async () => {
    const mockResult = {
      id: "1",
      title: "Test Ticket",
      attachmentAssetIds: ["asset-1"],
      attachments: [{ id: "att-1", name: "file.png", filePath: "/uploads/file.png", mimeType: "image/png" }],
    };
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { syncTicketAttachments: mockResult },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await syncTicketAttachments("http://localhost:8000", "1", ["asset-1"]);
    expect(result).toEqual(mockResult);
  });

  it("throws when Apollo mutation returns no data", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { syncTicketAttachments: null },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      syncTicketAttachments("http://localhost:8000", "1", ["asset-1"]),
    ).rejects.toThrow("Gagal menyinkronkan lampiran ticket.");
  });

  it("re-throws Apollo mutation errors", async () => {
    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("Network error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      syncTicketAttachments("http://localhost:8000", "1", ["asset-1"]),
    ).rejects.toThrow("Network error");
  });

  it("handles non-Error thrown values", async () => {
    const mockClient = {
      mutate: vi.fn().mockRejectedValue("string error"),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(
      syncTicketAttachments("http://localhost:8000", "1", ["asset-1"]),
    ).rejects.toThrow("string error");
  });
});

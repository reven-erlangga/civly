import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Hoisted mock refs ──

const {
  mockQuery,
  mockMutate,
  mockGetApolloClient,
  mockFormatGraphqlUrl,
  mockGetDeviceHeaders,
  mockEnqueueAndSync,
  mockRegisterSyncMutation,
} = vi.hoisted(() => ({
  mockQuery: vi.fn(),
  mockMutate: vi.fn(),
  mockGetApolloClient: vi.fn(() => ({ query: mockQuery, mutate: mockMutate })),
  mockFormatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
  mockGetDeviceHeaders: vi.fn(() => Promise.resolve({ "X-Device": "test" })),
  mockEnqueueAndSync: vi.fn(),
  mockRegisterSyncMutation: vi.fn(),
}));

// ── Module mocks ──

vi.mock("../../../../../../shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: mockGetApolloClient,
}));

vi.mock("../../../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
  getDeviceHeaders: () => mockGetDeviceHeaders(),
  enqueueAndSync: (...args: any[]) => mockEnqueueAndSync(...args),
  registerSyncMutation: (...args: any[]) => mockRegisterSyncMutation(...args),
}));

vi.mock("../../../read/graphql/procurement-documents.graphql", () => ({
  PROCUREMENT_DOCUMENTS_QUERY: "PROCUREMENT_DOCUMENTS_QUERY_MOCK",
}));

vi.mock("../../../remove/graphql/delete-procurement-document.graphql", () => ({
  DELETE_PROCUREMENT_DOCUMENT_MUTATION: "DELETE_PROCUREMENT_DOCUMENT_MUTATION_MOCK",
}));

// ── Module under test ──

import {
  fetchDocuments,
  uploadDocument,
  deleteDocument,
} from "../document.service";

describe("document.service", () => {
  const SERVER = "http://test:8000";

  describe("module-level registration", () => {
    it("registers procurement_document/delete sync mutation on import", () => {
      expect(mockRegisterSyncMutation).toHaveBeenCalledWith(
        "procurement_document",
        "delete",
        "DELETE_PROCUREMENT_DOCUMENT_MUTATION_MOCK",
      );
    });
  });

  describe("fetchDocuments", () => {
    const PROC_ID = "p1";

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("returns empty array when serverUrl is empty", async () => {
      const result = await fetchDocuments("", PROC_ID);
      expect(result).toEqual([]);
      expect(mockQuery).not.toHaveBeenCalled();
    });

    it("returns empty array when procurementId is empty", async () => {
      const result = await fetchDocuments(SERVER, "");
      expect(result).toEqual([]);
      expect(mockQuery).not.toHaveBeenCalled();
    });

    it("returns documents on successful query", async () => {
      const docs = [
        { id: "d1", procurementId: PROC_ID, identity: "doc1", url: "http://ex.com/doc1" },
        { id: "d2", procurementId: PROC_ID, identity: "doc2", url: "http://ex.com/doc2" },
      ];
      mockQuery.mockResolvedValue({ data: { procurementDocuments: docs } });

      const result = await fetchDocuments(SERVER, PROC_ID);

      expect(result).toEqual(docs);
      expect(mockGetDeviceHeaders).toHaveBeenCalledOnce();
      expect(mockFormatGraphqlUrl).toHaveBeenCalledWith(SERVER);
      expect(mockGetApolloClient).toHaveBeenCalledWith(
        `${SERVER}/graphql`,
        { "X-Device": "test" },
      );
      expect(mockQuery).toHaveBeenCalledWith(
        expect.objectContaining({
          query: "PROCUREMENT_DOCUMENTS_QUERY_MOCK",
          variables: { procurementId: PROC_ID },
          fetchPolicy: "network-only",
        }),
      );
    });

    it("returns empty array when procurementDocuments is null", async () => {
      mockQuery.mockResolvedValue({ data: { procurementDocuments: null } });
      const result = await fetchDocuments(SERVER, PROC_ID);
      expect(result).toEqual([]);
    });

    it("returns empty array when data is null", async () => {
      mockQuery.mockResolvedValue({ data: null });
      const result = await fetchDocuments(SERVER, PROC_ID);
      expect(result).toEqual([]);
    });

    it("returns empty array on query error (caught)", async () => {
      mockQuery.mockRejectedValue(new Error("Network error"));
      const result = await fetchDocuments(SERVER, PROC_ID);
      expect(result).toEqual([]);
    });
  });

  describe("uploadDocument", () => {
    const PROC_ID = "p1";

    beforeEach(() => {
      vi.clearAllMocks();
    });
    const file = new File(["test"], "test.pdf", { type: "application/pdf" });

    beforeEach(() => {
      vi.stubGlobal("fetch", vi.fn());
    });

    it("returns UploadResult on successful upload", async () => {
      const uploadResult = { id: "d1", procurement_id: PROC_ID, identity: "test.pdf", url: "http://ex.com/doc1" };
      (globalThis as any).fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(uploadResult),
      });

      const result = await uploadDocument(SERVER, PROC_ID, file);
      expect(result).toEqual(uploadResult);
    });

    it("sends the given Idempotency-Key so backend can dedup retries", async () => {
      (globalThis as any).fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ id: "d1" }),
      });

      await uploadDocument(SERVER, PROC_ID, file, "ik-fixed-1");

      expect((globalThis as any).fetch).toHaveBeenCalledWith(
        `${SERVER}/api/upload`,
        expect.objectContaining({
          method: "POST",
          headers: { "Idempotency-Key": "ik-fixed-1" },
        }),
      );
    });

    it("generates a UUID key when none is passed", async () => {
      (globalThis as any).fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ id: "d1" }),
      });

      await uploadDocument(SERVER, PROC_ID, file);

      const [, init] = (globalThis as any).fetch.mock.calls[0];
      expect(init.headers["Idempotency-Key"]).toMatch(/^[0-9a-f-]{36}$/i);
    });

    it("returns null when upload fails (status not ok)", async () => {
      (globalThis as any).fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: () => Promise.resolve("Internal error"),
      });

      const result = await uploadDocument(SERVER, PROC_ID, file);
      expect(result).toBeNull();
    });

    it("returns null when fetch throws", async () => {
      (globalThis as any).fetch = vi.fn().mockRejectedValue(new Error("Network error"));
      const result = await uploadDocument(SERVER, PROC_ID, file);
      expect(result).toBeNull();
    });
  });

  describe("deleteDocument", () => {
    const DOC_ID = "d1";

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("returns false when serverUrl is empty", async () => {
      const result = await deleteDocument("", DOC_ID);
      expect(result).toBe(false);
      expect(mockMutate).not.toHaveBeenCalled();
    });

    it("returns false when documentId is empty", async () => {
      const result = await deleteDocument(SERVER, "");
      expect(result).toBe(false);
      expect(mockMutate).not.toHaveBeenCalled();
    });

    it("returns true when mutation succeeds", async () => {
      mockMutate.mockResolvedValue({ data: { deleteProcurementDocument: true } });

      const result = await deleteDocument(SERVER, DOC_ID);
      expect(result).toBe(true);
      expect(mockMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          mutation: "DELETE_PROCUREMENT_DOCUMENT_MUTATION_MOCK",
          variables: { id: DOC_ID },
        }),
      );
    });

    it("enqueues and returns false when mutation throws", async () => {
      mockMutate.mockRejectedValue(new Error("Network error"));

      const result = await deleteDocument(SERVER, DOC_ID);
      expect(result).toBe(false);
      expect(mockEnqueueAndSync).toHaveBeenCalledWith(
        "procurement_document",
        "delete",
        { id: DOC_ID },
        SERVER,
      );
    });
  });
});

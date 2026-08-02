import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Hoisted mock refs (vi.mock factories run before ordinary declarations) ──

const { mockQuery, mockGetApolloClient, mockFormatGraphqlUrl, mockGetDeviceHeaders } =
    vi.hoisted(() => ({
        mockQuery: vi.fn(),
        mockGetApolloClient: vi.fn(() => ({ query: mockQuery })),
        mockFormatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
        mockGetDeviceHeaders: vi.fn(() =>
            Promise.resolve({ "X-Device": "test" }),
        ),
    }));

// ── Module mocks ──────────────────────────────────────────────────────────

vi.mock("../../../../shared/graphql/apollo-client.graphql", () => ({
    getApolloClient: mockGetApolloClient,
}));

vi.mock("../../../../shared/utils/sync.util", () => ({
    formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
    getDeviceHeaders: () => mockGetDeviceHeaders(),
}));

// ── Module under test ─────────────────────────────────────────────────────

import { fetchActivities } from "../activity-repository.service";

//
// normalizeError() is an internal (unexported) function in the source
// module.  We exercise it indirectly by making fetchActivities reject
// through the caught error path.
//

describe("normalizeError (internal, exercised via fetchActivities)", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('returns translated Indonesian error for "failed to fetch"', async () => {
        mockQuery.mockRejectedValue(new Error("failed to fetch"));
        await expect(fetchActivities("http://server:8000")).rejects.toThrow(
            "Tidak dapat terhubung ke server",
        );
    });

    it('returns translated Indonesian error for "networkerror" (no space)', async () => {
        mockQuery.mockRejectedValue(new Error("networkerror"));
        await expect(fetchActivities("http://server:8000")).rejects.toThrow(
            "Tidak dapat terhubung ke server",
        );
    });

    it('returns translated Indonesian error for "network error" (with space)', async () => {
        mockQuery.mockRejectedValue(new Error("network error"));
        await expect(fetchActivities("http://server:8000")).rejects.toThrow(
            "Tidak dapat terhubung ke server",
        );
    });

    it('returns translated Indonesian error for "load error"', async () => {
        mockQuery.mockRejectedValue(new Error("load error"));
        await expect(fetchActivities("http://server:8000")).rejects.toThrow(
            "Tidak dapat terhubung ke server",
        );
    });

    it("passes non-network Error instances through as-is", async () => {
        mockQuery.mockRejectedValue(
            new Error("GraphQL error: field not found"),
        );
        await expect(fetchActivities("http://server:8000")).rejects.toThrow(
            "GraphQL error: field not found",
        );
    });

    it("wraps non-Error thrown values in new Error via String()", async () => {
        mockQuery.mockRejectedValue("string error");
        await expect(fetchActivities("http://server:8000")).rejects.toThrow(
            "string error",
        );
    });
});

describe("fetchActivities", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns empty array when serverUrl is empty", async () => {
        const result = await fetchActivities("");
        expect(result).toEqual([]);
        expect(mockQuery).not.toHaveBeenCalled();
        expect(mockGetApolloClient).not.toHaveBeenCalled();
        expect(mockGetDeviceHeaders).not.toHaveBeenCalled();
    });

    it("returns activities data on successful query", async () => {
        const activities = [
            {
                id: "1",
                entityId: "e1",
                entityType: "company",
                action: "create",
                description: "Created",
                createdAt: "2026-01-01",
            },
            {
                id: "2",
                entityId: "e2",
                entityType: "project",
                action: "update",
                description: "Updated",
                createdAt: "2026-01-02",
            },
        ];
        mockQuery.mockResolvedValue({ data: { allActivities: activities } });

        const result = await fetchActivities("http://server:8000", 10, 0);

        expect(result).toEqual(activities);
        expect(mockGetDeviceHeaders).toHaveBeenCalledOnce();
        expect(mockFormatGraphqlUrl).toHaveBeenCalledWith(
            "http://server:8000",
        );
        expect(mockGetApolloClient).toHaveBeenCalledWith(
            "http://server:8000/graphql",
            { "X-Device": "test" },
        );
        expect(mockQuery).toHaveBeenCalledWith(
            expect.objectContaining({
                variables: { limit: 10, offset: 0 },
                fetchPolicy: "network-only",
            }),
        );
    });

    it("returns empty array when allActivities is null", async () => {
        mockQuery.mockResolvedValue({ data: { allActivities: null } });
        const result = await fetchActivities("http://server:8000");
        expect(result).toEqual([]);
    });

    it("returns empty array when data is null", async () => {
        mockQuery.mockResolvedValue({ data: null });
        const result = await fetchActivities("http://server:8000");
        expect(result).toEqual([]);
    });

    it("throws normalizeError'd error on network error", async () => {
        mockQuery.mockRejectedValue(new Error("Failed to fetch"));
        await expect(fetchActivities("http://server:8000")).rejects.toThrow(
            "Tidak dapat terhubung ke server (http://server:8000/graphql). Pastikan server backend sudah berjalan.",
        );
    });
});

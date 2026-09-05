import { describe, it, expect, vi, beforeEach } from "vitest";

// ---- Hoisted mock refs ----

const { mockQuery } = vi.hoisted(() => ({
    mockQuery: vi.fn(),
}));

// ---- Module-level mocks ----

vi.mock("../../../../shared/utils/sync.util", () => ({
    formatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
    getDeviceHeaders: vi.fn(async () => ({ "X-Device": "test" })),
}));
vi.mock("../../../../shared/graphql/apollo-client.graphql", () => ({
    getApolloClient: vi.fn(() => ({
        query: mockQuery,
    })),
}));

// ---- Module under test ----

import { fetchSmartSearch } from "./search.service";

// =============================================================================
// fetchSmartSearch
// =============================================================================

describe("fetchSmartSearch", () => {
    const SERVER = "http://test:8000";
    const QUERY = "test";
    const LIMIT = 5;

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // -- Edge cases: early return --

    it("returns [] when serverUrl is empty", async () => {
        const result = await fetchSmartSearch("", QUERY, LIMIT);

        expect(result).toEqual([]);
        // No network calls should be made
        expect(mockQuery).not.toHaveBeenCalled();
    });

    it("returns [] when query length is less than 2", async () => {
        const result = await fetchSmartSearch(SERVER, "a", LIMIT);

        expect(result).toEqual([]);
        expect(mockQuery).not.toHaveBeenCalled();
    });

    // -- Success flow --

    it("returns results on successful query", async () => {
        const expectedResults = [
            { id: "1", title: "Result 1", subtitle: null, category: "project", icon: "folder", path: "/projects/1" },
            { id: "2", title: "Result 2", subtitle: "Subtitle", category: "ticket", icon: "ticket", path: "/tickets/2" },
        ];
        mockQuery.mockResolvedValue({
            data: { smartSearch: expectedResults },
        });

        const result = await fetchSmartSearch(SERVER, QUERY, LIMIT);

        expect(result).toEqual(expectedResults);
        expect(mockQuery).toHaveBeenCalledTimes(1);
        // Verify query was called with correct variables
        const callArgs = mockQuery.mock.calls[0][0];
        expect(callArgs.variables).toEqual({
            input: { query: QUERY, limitPerCategory: LIMIT },
        });
    });

    it("returns [] when smartSearch field is null", async () => {
        mockQuery.mockResolvedValue({
            data: { smartSearch: null },
        });

        const result = await fetchSmartSearch(SERVER, QUERY, LIMIT);

        expect(result).toEqual([]);
    });

    // -- Error handling --

    it("returns [] on query error (rejected promise)", async () => {
        mockQuery.mockRejectedValue(new Error("Network error"));

        const result = await fetchSmartSearch(SERVER, QUERY, LIMIT);

        expect(result).toEqual([]);
        expect(mockQuery).toHaveBeenCalledTimes(1);
    });

    it("returns [] when query throws a non-Error value", async () => {
        mockQuery.mockRejectedValue("string error");

        const result = await fetchSmartSearch(SERVER, QUERY, LIMIT);

        expect(result).toEqual([]);
    });
});

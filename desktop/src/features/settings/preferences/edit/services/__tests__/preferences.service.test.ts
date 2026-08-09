import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Hoisted mock refs ──────────────────────────────────────────────────────

const { mockQuery, mockMutate, mockGetApolloClient, mockFormatGraphqlUrl } =
    vi.hoisted(() => ({
        mockQuery: vi.fn(),
        mockMutate: vi.fn(),
        mockGetApolloClient: vi.fn(() => ({ query: mockQuery, mutate: mockMutate })),
        mockFormatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
    }));

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock("../../../../../../shared/graphql/apollo-client.graphql", () => ({
    getApolloClient: mockGetApolloClient,
}));
vi.mock("../../../../../../shared/utils/sync/format.util", () => ({
    formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
}));

// ── Module under test ───────────────────────────────────────────────────────

import { fetchPreferences, updatePreferences } from "../preferences.service";

// ── Shared test data ────────────────────────────────────────────────────────

const defaultPreferences = {
    language: "id",
    theme: "light" as const,
    fontSize: "medium" as const,
    notifications: true,
};

// ── Tests ─────────────────────────────────────────────────────────────────

describe("fetchPreferences", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("throws 'URL Server wajib diisi.' when serverUrl is empty", async () => {
        await expect(fetchPreferences("")).rejects.toThrow(
            "URL Server wajib diisi.",
        );
        expect(mockFormatGraphqlUrl).not.toHaveBeenCalled();
        expect(mockGetApolloClient).not.toHaveBeenCalled();
        expect(mockQuery).not.toHaveBeenCalled();
    });

    it("returns preferences data on successful query", async () => {
        mockQuery.mockResolvedValue({ data: { preferences: defaultPreferences } });

        const result = await fetchPreferences("http://server:8000");

        expect(result).toEqual(defaultPreferences);
        expect(mockFormatGraphqlUrl).toHaveBeenCalledWith("http://server:8000");
        expect(mockGetApolloClient).toHaveBeenCalledWith(
            "http://server:8000/graphql",
        );
        expect(mockQuery).toHaveBeenCalledWith(
            expect.objectContaining({
                fetchPolicy: "network-only",
            }),
        );
    });

    it("calls formatGraphqlUrl and getApolloClient with correct server URL", async () => {
        mockQuery.mockResolvedValue({ data: { preferences: defaultPreferences } });

        await fetchPreferences("https://civly.example.com");

        expect(mockFormatGraphqlUrl).toHaveBeenCalledWith(
            "https://civly.example.com",
        );
        expect(mockGetApolloClient).toHaveBeenCalledWith(
            "https://civly.example.com/graphql",
        );
    });

    it("throws when data is null (query returns null)", async () => {
        mockQuery.mockResolvedValue({ data: null });

        await expect(fetchPreferences("http://server:8000")).rejects.toThrow();
    });

    it("returns null when data.preferences is null", async () => {
        mockQuery.mockResolvedValue({ data: { preferences: null } });

        const result = await fetchPreferences("http://server:8000");

        expect(result).toBeNull();
    });

    it("propagates GraphQL errors from the query", async () => {
        mockQuery.mockRejectedValue(new Error("GraphQL error: field not found"));

        await expect(fetchPreferences("http://server:8000")).rejects.toThrow(
            "GraphQL error: field not found",
        );
    });

    it("propagates network errors from the query", async () => {
        mockQuery.mockRejectedValue(new Error("Network request failed"));

        await expect(fetchPreferences("http://server:8000")).rejects.toThrow(
            "Network request failed",
        );
    });
});

describe("updatePreferences", () => {
    const updateInput = { language: "en", theme: "dark" as const };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("throws 'URL Server wajib diisi.' when serverUrl is empty", async () => {
        await expect(updatePreferences("", updateInput)).rejects.toThrow(
            "URL Server wajib diisi.",
        );
        expect(mockFormatGraphqlUrl).not.toHaveBeenCalled();
        expect(mockGetApolloClient).not.toHaveBeenCalled();
        expect(mockMutate).not.toHaveBeenCalled();
    });

    it("returns updated preferences data on successful mutation", async () => {
        const updated = { ...defaultPreferences, ...updateInput };
        mockMutate.mockResolvedValue({ data: { updatePreferences: updated } });

        const result = await updatePreferences("http://server:8000", updateInput);

        expect(result).toEqual(updated);
        expect(mockFormatGraphqlUrl).toHaveBeenCalledWith("http://server:8000");
        expect(mockGetApolloClient).toHaveBeenCalledWith(
            "http://server:8000/graphql",
        );
        expect(mockMutate).toHaveBeenCalledWith(
            expect.objectContaining({
                variables: { input: updateInput },
            }),
        );
    });

    it("calls mutation with the correct input variables", async () => {
        const input = { notifications: false };
        mockMutate.mockResolvedValue({
            data: { updatePreferences: { ...defaultPreferences, ...input } },
        });

        await updatePreferences("http://server:8000", input);

        expect(mockMutate).toHaveBeenCalledWith(
            expect.objectContaining({
                variables: { input },
            }),
        );
    });

    it("propagates GraphQL errors from the mutation", async () => {
        mockMutate.mockRejectedValue(
            new Error("GraphQL error: validation failed"),
        );

        await expect(
            updatePreferences("http://server:8000", updateInput),
        ).rejects.toThrow("GraphQL error: validation failed");
    });

    it("propagates network errors from the mutation", async () => {
        mockMutate.mockRejectedValue(new Error("Network request failed"));

        await expect(
            updatePreferences("http://server:8000", updateInput),
        ).rejects.toThrow("Network request failed");
    });

    it("throws when mutation returns null data", async () => {
        mockMutate.mockResolvedValue({ data: null });

        await expect(
            updatePreferences("http://server:8000", updateInput),
        ).rejects.toThrow();
    });
});

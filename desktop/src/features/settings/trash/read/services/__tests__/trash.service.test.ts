import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchTrashItems, restoreItem, permanentDelete } from "../trash.service";
import type { ApolloClient } from "@apollo/client/core";

vi.mock("@shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: vi.fn(),
}));

vi.mock("@shared/utils/sync/format.util", () => ({
  formatGraphqlUrl: vi.fn((url: string) => url + "/graphql"),
}));

import { getApolloClient } from "@shared/graphql/apollo-client.graphql";

function makeTrashItem(overrides = {}) {
  return {
    id: "procurement:abc-123",
    type: "procurement",
    name: "Server Rack",
    deletedAt: "2026-01-01T00:00:00Z",
    originalId: "abc-123",
    ...overrides,
  };
}

describe("fetchTrashItems", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns empty array when serverUrl is empty", async () => {
    expect(await fetchTrashItems("")).toEqual([]);
  });

  it("returns trash items from query result", async () => {
    const items = [makeTrashItem()];
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { trashItems: items } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchTrashItems("http://localhost:8080");
    expect(result).toEqual(items);
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" }),
    );
  });
});

describe("restoreItem", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws when serverUrl is empty", async () => {
    await expect(restoreItem("", "procurement:abc")).rejects.toThrow("URL Server dan ID wajib diisi.");
  });

  it("calls restore mutation", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({ data: { restoreFromTrash: makeTrashItem() } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await restoreItem("http://localhost:8080", "procurement:abc");
    expect(mockClient.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { id: "procurement:abc" } }),
    );
  });
});

describe("permanentDelete", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws when serverUrl is empty", async () => {
    await expect(permanentDelete("", "procurement:abc")).rejects.toThrow("URL Server dan ID wajib diisi.");
  });

  it("calls permanent delete mutation", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({ data: { permanentlyDelete: true } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await permanentDelete("http://localhost:8080", "procurement:abc");
    expect(mockClient.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { id: "procurement:abc" } }),
    );
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchAssets,
  addAsset,
  updateAsset,
  deleteAsset,
} from "../asset.service";
import type { ApolloClient } from "@apollo/client/core";

// Mock external dependencies
vi.mock("@shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: vi.fn(),
}));

const mockEnqueueAndSync = vi.hoisted(() => vi.fn());

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: vi.fn((url: string) => url + "/graphql"),
  getDeviceHeaders: vi.fn(() => Promise.resolve({ "device-id": "test-device" })),
  enqueueAndSync: (...args: any[]) => mockEnqueueAndSync(...args),
  registerSyncMutation: vi.fn(),
}));

import { getApolloClient } from "@shared/graphql/apollo-client.graphql";

function makeAsset(overrides = {}) {
  return {
    id: "asset-1",
    procurementId: "proc-1",
    assetName: "Server R760",
    specification: "2U",
    quantity: 2,
    unit: "unit",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("fetchAssets", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns empty array when serverUrl is empty", async () => {
    expect(await fetchAssets("", "proc-1")).toEqual([]);
  });

  it("returns empty array when procurementId is empty", async () => {
    expect(await fetchAssets("http://localhost:8080", "")).toEqual([]);
  });

  it("returns assets from query result", async () => {
    const assets = [makeAsset()];
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { procurementAssets: assets } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchAssets("http://localhost:8080", "proc-1");
    expect(result).toEqual(assets);
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { procurementId: "proc-1" }, fetchPolicy: "network-only" }),
    );
  });

  it("returns empty array on error", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("fail")),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);
    expect(await fetchAssets("http://localhost:8080", "proc-1")).toEqual([]);
  });
});

describe("addAsset", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns null when serverUrl is empty", async () => {
    expect(await addAsset("", "proc-1", { assetName: "X" })).toBeNull();
  });

  it("queues locally then syncs to backend", async () => {
    const created = makeAsset();
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({ data: { addProcurementAsset: created } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await addAsset("http://localhost:8080", "proc-1", {
      assetName: "Server R760",
      specification: "2U",
      quantity: 2,
      unit: "unit",
    });

    expect(mockEnqueueAndSync).toHaveBeenCalledWith(
      "procurement_asset",
      "create",
      expect.objectContaining({
        procurementId: "proc-1",
        input: expect.objectContaining({ assetName: "Server R760" }),
      }),
      "http://localhost:8080",
    );
    expect(result).toEqual(created);
  });

  it("returns null when backend sync fails (still queued offline)", async () => {
    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("offline")),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await addAsset("http://localhost:8080", "proc-1", { assetName: "X" });
    expect(result).toBeNull();
    expect(mockEnqueueAndSync).toHaveBeenCalled();
  });
});

describe("updateAsset", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queues update and returns updated asset", async () => {
    const updated = makeAsset({ quantity: 3 });
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({ data: { updateProcurementAsset: updated } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await updateAsset("http://localhost:8080", "asset-1", { quantity: 3 });
    expect(mockEnqueueAndSync).toHaveBeenCalledWith(
      "procurement_asset",
      "update",
      expect.objectContaining({ id: "asset-1", input: expect.objectContaining({ quantity: 3 }) }),
      "http://localhost:8080",
    );
    expect(result).toEqual(updated);
  });

  it("returns null when serverUrl is empty", async () => {
    expect(await updateAsset("", "asset-1", { quantity: 3 })).toBeNull();
  });
});

describe("deleteAsset", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queues delete and returns true when backend confirms", async () => {
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({ data: { deleteProcurementAsset: true } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await deleteAsset("http://localhost:8080", "asset-1");
    expect(mockEnqueueAndSync).toHaveBeenCalledWith(
      "procurement_asset",
      "delete",
      { id: "asset-1" },
      "http://localhost:8080",
    );
    expect(result).toBe(true);
  });

  it("returns false when serverUrl is empty", async () => {
    expect(await deleteAsset("", "asset-1")).toBe(false);
  });
});

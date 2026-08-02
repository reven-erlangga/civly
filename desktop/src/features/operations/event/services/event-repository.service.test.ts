import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchEvents,
  fetchEventsByIds,
  createEvent,
} from "./event-repository.service";
import type { ApolloClient } from "@apollo/client/core";
import type { CreateEventInput, Event } from "../types/event.type";

// Mock external dependencies
vi.mock("../../../../shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: vi.fn(),
}));

vi.mock("../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: vi.fn((url: string) => url + "/graphql"),
  getDeviceHeaders: vi.fn(() => Promise.resolve({ "device-id": "test-device" })),
  syncMutation: vi.fn(),
  registerSyncMutation: vi.fn(),
  enqueueAndSync: vi.fn(),
}));

import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders, syncMutation } from "@shared/utils/sync.util";

describe("fetchEvents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchEvents("");
    expect(result).toEqual([]);
  });

  it("returns events from query result without optional params", async () => {
    const mockEvents: Event[] = [
      { id: "1", title: "Event A", eventDate: "2026-07-15T10:00:00Z" },
      { id: "2", title: "Event B", eventDate: "2026-07-16T14:00:00Z" },
    ];
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { events: mockEvents },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEvents("http://localhost:8000");
    expect(result).toEqual(mockEvents);
    expect(formatGraphqlUrl).toHaveBeenCalledWith("http://localhost:8000");
    expect(getDeviceHeaders).toHaveBeenCalled();
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({
        fetchPolicy: "network-only",
        variables: {},
      }),
    );
  });

  it("passes month and year variables when provided", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { events: [] },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchEvents("http://localhost:8000", 7, 2026);
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { month: 7, year: 2026 },
      }),
    );
  });

  it("returns empty array when data is undefined", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: undefined }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEvents("http://localhost:8000");
    expect(result).toEqual([]);
  });

  it("returns empty array when events field is null", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { events: null },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEvents("http://localhost:8000");
    expect(result).toEqual([]);
  });

  it("uses network-only fetch policy", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { events: [] } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchEvents("http://localhost:8000");
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" }),
    );
  });

  it("re-throws Error instances from query", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("GraphQL error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchEvents("http://localhost:8000")).rejects.toThrow("GraphQL error");
  });

  it("wraps non-Error thrown values in Error", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue("string error"),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchEvents("http://localhost:8000")).rejects.toThrow("string error");
  });

  it("wraps null thrown values in Error", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(null),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchEvents("http://localhost:8000")).rejects.toThrow("null");
  });
});

describe("fetchEventsByIds", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchEventsByIds("", ["1", "2"]);
    expect(result).toEqual([]);
  });

  it("returns empty array when ids array is empty", async () => {
    const result = await fetchEventsByIds("http://localhost:8000", []);
    expect(result).toEqual([]);
  });

  it("returns events from query result", async () => {
    const mockEvents: Event[] = [
      { id: "1", title: "Event A", eventDate: "2026-07-15T10:00:00Z" },
    ];
    const mockClient = {
      query: vi.fn().mockResolvedValue({
        data: { eventsByIds: mockEvents },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEventsByIds("http://localhost:8000", ["1"]);
    expect(result).toEqual(mockEvents);
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { ids: ["1"] },
        fetchPolicy: "network-only",
      }),
    );
  });

  it("returns empty array when data is undefined", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: undefined }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEventsByIds("http://localhost:8000", ["1"]);
    expect(result).toEqual([]);
  });

  it("returns empty array when eventsByIds is null", async () => {
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { eventsByIds: null } }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEventsByIds("http://localhost:8000", ["1"]);
    expect(result).toEqual([]);
  });

  it("re-throws Error instances from query", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("GraphQL error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchEventsByIds("http://localhost:8000", ["1"])).rejects.toThrow("GraphQL error");
  });

  it("wraps non-Error thrown values in Error", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue("string error"),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchEventsByIds("http://localhost:8000", ["1"])).rejects.toThrow("string error");
  });
});

describe("createEvent", () => {
  const mockInput: CreateEventInput = {
    title: "New Event",
    eventDate: "2026-07-20T09:00:00Z",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(createEvent("", mockInput)).rejects.toThrow("URL Server wajib diisi.");
  });

  it("returns event from syncMutation path", async () => {
    const mockEvent: Event = { id: "1", title: "New Event", eventDate: "2026-07-20T09:00:00Z" };
    vi.mocked(syncMutation).mockResolvedValue({
      data: { createEvent: mockEvent },
    });

    const result = await createEvent("http://localhost:8000", mockInput);
    expect(result).toEqual(mockEvent);
    expect(syncMutation).toHaveBeenCalledWith(
      expect.anything(),
      { input: mockInput },
      "event",
      "create",
      "http://localhost:8000",
    );
  });

  it("falls back to direct Apollo mutate when syncMutation returns queued-only (no createEvent)", async () => {
    // syncMutation returns data without createEvent (queued-only scenario)
    vi.mocked(syncMutation).mockResolvedValue({ data: {} });

    const mockEvent: Event = { id: "2", title: "New Event", eventDate: "2026-07-20T09:00:00Z" };
    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { createEvent: mockEvent },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await createEvent("http://localhost:8000", mockInput);
    expect(result).toEqual(mockEvent);
    expect(mockClient.mutate).toHaveBeenCalled();
  });

  it("throws Gagal membuat event when fallback Apollo mutate returns null data", async () => {
    vi.mocked(syncMutation).mockResolvedValue({ data: {} });

    const mockClient = {
      mutate: vi.fn().mockResolvedValue({
        data: { createEvent: null },
      }),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(createEvent("http://localhost:8000", mockInput)).rejects.toThrow(
      "Gagal membuat event.",
    );
  });

  it("re-throws Error from syncMutation", async () => {
    vi.mocked(syncMutation).mockRejectedValue(new Error("Sync failed"));

    await expect(createEvent("http://localhost:8000", mockInput)).rejects.toThrow("Sync failed");
  });

  it("re-throws Error from fallback Apollo mutate", async () => {
    vi.mocked(syncMutation).mockResolvedValue({ data: {} });

    const mockClient = {
      mutate: vi.fn().mockRejectedValue(new Error("Network error")),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(createEvent("http://localhost:8000", mockInput)).rejects.toThrow("Network error");
  });

  it("wraps non-Error thrown from fallback mutate in Error", async () => {
    vi.mocked(syncMutation).mockResolvedValue({ data: {} });

    const mockClient = {
      mutate: vi.fn().mockRejectedValue("string error"),
    } as unknown as ApolloClient<any>;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(createEvent("http://localhost:8000", mockInput)).rejects.toThrow("string error");
  });
});

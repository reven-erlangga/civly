import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchEvents,
  fetchEventsByIds,
  createEvent,
  updateEvent,
  deleteEvent,
} from "./event-repository.service";
import type { ApolloClient } from "@apollo/client/core";
import type { CreateEventInput, Event, UpdateEventInput } from "../types/event.type";

// Mock external dependencies
vi.mock("@shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: vi.fn(),
}));

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: vi.fn((url: string) => url + "/graphql"),
  getDeviceHeaders: vi.fn(() => Promise.resolve({ "device-id": "test-device" })),
  syncMutation: vi.fn(() => Promise.resolve({ success: true })),
  enqueueAndSync: vi.fn(() => Promise.resolve()),
  registerSyncMutation: vi.fn(),
}));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders, syncMutation, enqueueAndSync } from "@shared/utils/sync.util";
import { invoke } from "@tauri-apps/api/core";

describe("fetchEvents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (window as any).__TAURI_INTERNALS__ = {};
    // These suites cover the Tauri IPC path (`invoke` is mocked below the API).
    (window as any).__TAURI_INTERNALS__ = {};
  });

  it("returns local events when serverUrl is empty", async () => {
    vi.mocked(invoke).mockResolvedValue([{ id: "temp-1", title: "A", event_date: "2026-07-01T00:00:00Z" }]);
    const result = await fetchEvents("");
    expect(invoke).toHaveBeenCalledWith("list_events", { month: 0, year: 0 });
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("A");
    expect(result[0].eventDate).toBe("2026-07-01T00:00:00Z");
  });

  it("returns local cache when backend query fails", async () => {
    vi.mocked(invoke).mockResolvedValue([{ id: "temp-1", title: "A", event_date: "2026-07-01T00:00:00Z" }]);
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("offline")),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEvents("http://localhost:8080");
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("A");
  });

  it("caches backend events and returns merged local cache on success", async () => {
    let listCalls = 0;
    vi.mocked(invoke).mockImplementation((cmd: string) => {
      if (cmd === "save_event_sync") return Promise.resolve(undefined);
      if (cmd === "list_events") {
        listCalls++;
        return Promise.resolve(listCalls === 1 ? [] : [{ id: "1", title: "Backend", event_date: "2026-07-15T10:00:00Z" }]);
      }
      return Promise.resolve(undefined);
    });
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { events: [{ id: "1", title: "Backend", eventDate: "2026-07-15T10:00:00Z" }] } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEvents("http://localhost:8080");
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Backend");
    // Backend events are cached locally
    expect(invoke).toHaveBeenCalledWith("save_event_sync", { event: expect.objectContaining({ id: "1", title: "Backend" }) });
    expect(mockClient.query).toHaveBeenCalledWith(expect.objectContaining({ fetchPolicy: "network-only" }));
  });

  it("dedupes a synced temp-id event against its backend copy", async () => {
    // local cache has both the pending temp row AND its synced copy (is_store=1)
    vi.mocked(invoke).mockImplementation((cmd: string) => {
      if (cmd === "save_event_sync") return Promise.resolve(undefined);
      if (cmd === "list_events") {
        return Promise.resolve([
          { id: "temp-1", title: "Event A", event_date: "2026-07-15T10:00:00Z", is_store: 1 },
          { id: "real-1", title: "Event A", event_date: "2026-07-15T10:00:00Z", is_store: 1 },
        ]);
      }
      return Promise.resolve(undefined);
    });
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { events: [{ id: "real-1", title: "Event A", eventDate: "2026-07-15T10:00:00Z" }] } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEvents("http://localhost:8080");
    // Only the backend (real-id) copy survives; temp-id row is dropped
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("real-1");
  });

  it("keeps a still-pending local event (not stored) alongside backend events", async () => {
    vi.mocked(invoke).mockImplementation((cmd: string) => {
      if (cmd === "save_event_sync") return Promise.resolve(undefined);
      if (cmd === "list_events") {
        return Promise.resolve([{ id: "temp-2", title: "Offline", event_date: "2026-07-20T10:00:00Z", is_store: 0 }]);
      }
      return Promise.resolve(undefined);
    });
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { events: [{ id: "real-1", title: "Backend", eventDate: "2026-07-15T10:00:00Z" }] } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEvents("http://localhost:8080");
    expect(result).toHaveLength(2);
    const ids = result.map(r => r.id);
    expect(ids).toContain("real-1");
    expect(ids).toContain("temp-2");
  });

  it("garbage-collects stale stored temp rows that synced via the offline queue", async () => {
    // local has a stored temp row (synced via queue, never reconciled) not on backend
    vi.mocked(invoke).mockImplementation((cmd: string) => {
      if (cmd === "save_event_sync") return Promise.resolve(undefined);
      if (cmd === "delete_event") return Promise.resolve(undefined);
      if (cmd === "list_events") {
        return Promise.resolve([{ id: "temp-9", title: "Old", event_date: "2026-07-01T10:00:00Z", is_store: 1 }]);
      }
      return Promise.resolve(undefined);
    });
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { events: [{ id: "real-1", title: "Backend", eventDate: "2026-07-15T10:00:00Z" }] } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchEvents("http://localhost:8080");
    // stale temp row is deleted (best-effort)
    expect(invoke).toHaveBeenCalledWith("delete_event", { id: "temp-9" });
  });

  it("passes month and year to local and backend query", async () => {
    vi.mocked(invoke).mockResolvedValue([]);
    const mockClient = {
      query: vi.fn().mockResolvedValue({ data: { events: [] } }),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await fetchEvents("http://localhost:8080", 7, 2026);
    expect(invoke).toHaveBeenCalledWith("list_events", { month: 7, year: 2026 });
    expect(mockClient.query).toHaveBeenCalledWith(expect.objectContaining({ variables: { month: 7, year: 2026 } }));
  });
});

describe("fetchEventsByIds", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (window as any).__TAURI_INTERNALS__ = {};
  });

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchEventsByIds("", ["1", "2"]);
    expect(result).toEqual([]);
  });

  it("returns empty array when ids array is empty", async () => {
    const result = await fetchEventsByIds("http://localhost:8080", []);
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
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEventsByIds("http://localhost:8080", ["1"]);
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
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    const result = await fetchEventsByIds("http://localhost:8080", ["1"]);
    expect(result).toEqual([]);
  });

  it("re-throws Error instances from query", async () => {
    const mockClient = {
      query: vi.fn().mockRejectedValue(new Error("GraphQL error")),
    } as unknown as ApolloClient;
    vi.mocked(getApolloClient).mockReturnValue(mockClient);

    await expect(fetchEventsByIds("http://localhost:8080", ["1"])).rejects.toThrow("GraphQL error");
  });
});

describe("createEvent", () => {
  const mockInput: CreateEventInput = {
    title: "New Event",
    eventDate: "2026-07-20T09:00:00Z",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (window as any).__TAURI_INTERNALS__ = {};
  });

  it("saves locally and returns local event when serverUrl is empty (offline-first)", async () => {
    vi.mocked(invoke).mockResolvedValue({ id: "temp-xyz", title: "New Event", event_date: "2026-07-20T09:00:00Z" });
    const result = await createEvent("", mockInput);
    expect(invoke).toHaveBeenCalledWith("save_event", { payload: expect.objectContaining({ title: "New Event" }) });
    expect(result.id).toBe("temp-xyz");
    expect(result.title).toBe("New Event");
    // No sync attempted without server
    expect(syncMutation).not.toHaveBeenCalled();
  });

  it("saves locally and queues sync when serverUrl provided", async () => {
    vi.mocked(invoke).mockResolvedValue({ id: "temp-xyz", title: "New Event", event_date: "2026-07-20T09:00:00Z" });
    vi.mocked(syncMutation).mockResolvedValue({ success: true });

    const result = await createEvent("http://localhost:8080", mockInput);
    expect(invoke).toHaveBeenCalledWith("save_event", { payload: expect.objectContaining({ title: "New Event" }) });
    expect(syncMutation).toHaveBeenCalledWith(
      expect.anything(),
      { input: expect.objectContaining({ title: "New Event", eventDate: "2026-07-20T09:00:00Z" }) },
      "event",
      "create",
      "http://localhost:8080",
    );
    expect(result.id).toBe("temp-xyz");
  });

  it("reconciles temp-id row with the backend event after a successful sync", async () => {
    vi.mocked(invoke).mockResolvedValue({ id: "temp-xyz", title: "New Event", event_date: "2026-07-20T09:00:00Z" });
    vi.mocked(syncMutation).mockResolvedValue({
      success: true,
      data: { createEvent: { id: "real-1", title: "New Event", eventDate: "2026-07-20T09:00:00Z" } },
    });

    await createEvent("http://localhost:8080", mockInput);
    // Await the fire-and-forget reconciliation
    await vi.waitFor(() => {
      // backend real-id copy is stored...
      expect(invoke).toHaveBeenCalledWith("save_event_sync", { event: expect.objectContaining({ id: "real-1" }) });
    });
    // ...and the temp-id row is deleted, so no permanent duplicate remains
    await vi.waitFor(() => {
      expect(invoke).toHaveBeenCalledWith("delete_event", { id: "temp-xyz" });
    });
  });

  it("does not reconcile when sync returns no createEvent (offline queue only)", async () => {
    vi.mocked(invoke).mockResolvedValue({ id: "temp-xyz", title: "New Event", event_date: "2026-07-20T09:00:00Z" });
    vi.mocked(syncMutation).mockResolvedValue({ success: true });

    await createEvent("http://localhost:8080", mockInput);
    await new Promise((r) => setTimeout(r, 10));
    // temp row must remain (no delete) since it still needs to be drained later
    expect(invoke).not.toHaveBeenCalledWith("delete_event", { id: "temp-xyz" });
  });

  it("falls back to optimistic local event if local save throws", async () => {
    vi.mocked(invoke).mockRejectedValue(new Error("db error"));
    const result = await createEvent("http://localhost:8080", mockInput);
    expect(result.title).toBe("New Event");
    expect(result.eventDate).toBe("2026-07-20T09:00:00Z");
    expect(result.id).toContain("temp-");
  });
});

describe("updateEvent", () => {
  const mockInput: UpdateEventInput = {
    title: "Updated Event",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (window as any).__TAURI_INTERNALS__ = {};
  });

  it("updates local DB and queues sync when serverUrl provided", async () => {
    vi.mocked(invoke).mockResolvedValue({ id: "real-1", title: "Updated Event", event_date: "2026-07-20T09:00:00Z" });
    vi.mocked(syncMutation).mockResolvedValue({ success: true });

    const result = await updateEvent("http://localhost:8080", "real-1", mockInput);
    // local upsert with existing id preserved
    expect(invoke).toHaveBeenCalledWith("save_event", { payload: expect.objectContaining({ id: "real-1", title: "Updated Event" }) });
    // sync queued for update
    expect(syncMutation).toHaveBeenCalledWith(
      expect.anything(),
      { id: "real-1", input: mockInput },
      "event",
      "update",
      "http://localhost:8080",
    );
    expect(result.id).toBe("real-1");
    expect(result.title).toBe("Updated Event");
  });

  it("updates local DB only when serverUrl is empty (offline-first)", async () => {
    vi.mocked(invoke).mockResolvedValue({ id: "real-1", title: "Updated Event", event_date: "2026-07-20T09:00:00Z" });
    const result = await updateEvent("", "real-1", mockInput);
    expect(invoke).toHaveBeenCalledWith("save_event", { payload: expect.objectContaining({ id: "real-1" }) });
    expect(syncMutation).not.toHaveBeenCalled();
    expect(result.id).toBe("real-1");
  });

  it("does not sync a temp-id event to the backend", async () => {
    vi.mocked(invoke).mockResolvedValue({ id: "temp-9", title: "Updated", event_date: "2026-07-20T09:00:00Z" });
    await updateEvent("http://localhost:8080", "temp-9", mockInput);
    expect(syncMutation).not.toHaveBeenCalled();
  });
});

describe("deleteEvent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (window as any).__TAURI_INTERNALS__ = {};
  });

  it("deletes local DB and queues sync when serverUrl provided", async () => {
    vi.mocked(invoke).mockResolvedValue(undefined);
    const result = await deleteEvent("http://localhost:8080", "real-1");
    expect(invoke).toHaveBeenCalledWith("delete_event", { id: "real-1" });
    expect(enqueueAndSync).toHaveBeenCalledWith("event", "delete", { id: "real-1" }, "http://localhost:8080");
    expect(result).toBe(true);
  });

  it("deletes local DB only when serverUrl is empty (offline-first)", async () => {
    vi.mocked(invoke).mockResolvedValue(undefined);
    const result = await deleteEvent("", "real-1");
    expect(invoke).toHaveBeenCalledWith("delete_event", { id: "real-1" });
    expect(enqueueAndSync).not.toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it("does not queue a temp-id event for backend delete", async () => {
    vi.mocked(invoke).mockResolvedValue(undefined);
    await deleteEvent("http://localhost:8080", "temp-9");
    expect(enqueueAndSync).not.toHaveBeenCalled();
  });
});
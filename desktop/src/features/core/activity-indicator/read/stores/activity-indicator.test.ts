import { describe, it, expect, vi, beforeEach } from "vitest";
import { activityState } from "./activity-indicator.stores.svelte";

describe("ActivityIndicatorState", () => {
  // Reset singleton state before each test
  beforeEach(() => {
    activityState.items = [];
    activityState.syncing = false;
  });

  it("initializes with empty items", () => {
    expect(activityState.items).toEqual([]);
  });

  it("initializes with syncing false", () => {
    expect(activityState.syncing).toBe(false);
  });

  it("initializes with pending count 0", () => {
    expect(activityState.pending).toBe(0);
  });

  it("initializes with hasError false", () => {
    expect(activityState.hasError).toBe(false);
  });

  it("addItem adds an item with pending status", () => {
    activityState.addItem({ id: "1", entityType: "company", action: "create", name: "Test Co" });
    expect(activityState.items).toHaveLength(1);
    expect(activityState.items[0].status).toBe("pending");
    expect(activityState.items[0].name).toBe("Test Co");
  });

  it("updateStatus changes item status", () => {
    activityState.addItem({ id: "2", entityType: "note", action: "sync", name: "Note" });
    activityState.updateStatus("2", "syncing");
    expect(activityState.items[0].status).toBe("syncing");
  });

  it("updateStatus can set error", () => {
    activityState.addItem({ id: "3", entityType: "file", action: "upload", name: "File" });
    activityState.updateStatus("3", "error", "Network error");
    expect(activityState.items[0].status).toBe("error");
    expect(activityState.items[0].error).toBe("Network error");
  });

  it("removeItem removes by id", () => {
    activityState.addItem({ id: "a", entityType: "x", action: "y", name: "A" });
    activityState.addItem({ id: "b", entityType: "x", action: "y", name: "B" });
    expect(activityState.items).toHaveLength(2);
    activityState.removeItem("a");
    expect(activityState.items).toHaveLength(1);
    expect(activityState.items[0].id).toBe("b");
  });

  it("clearSynced removes only synced items", () => {
    activityState.addItem({ id: "s1", entityType: "x", action: "y", name: "Synced" });
    activityState.addItem({ id: "p1", entityType: "x", action: "y", name: "Pending" });
    activityState.updateStatus("s1", "synced");
    activityState.clearSynced();
    expect(activityState.items).toHaveLength(1);
    expect(activityState.items[0].id).toBe("p1");
  });

  it("pending returns count of pending+syncing items", () => {
    activityState.addItem({ id: "i1", entityType: "x", action: "y", name: "I1" });
    activityState.addItem({ id: "i2", entityType: "x", action: "y", name: "I2" });
    activityState.updateStatus("i1", "syncing");
    activityState.updateStatus("i2", "synced");
    expect(activityState.pending).toBe(1);
  });

  it("hasError returns true when any item has error status", () => {
    activityState.addItem({ id: "e1", entityType: "x", action: "y", name: "Err" });
    activityState.updateStatus("e1", "error");
    expect(activityState.hasError).toBe(true);
  });

  it("hasError returns false when no errors", () => {
    activityState.addItem({ id: "o1", entityType: "x", action: "y", name: "Ok" });
    activityState.updateStatus("o1", "synced");
    expect(activityState.hasError).toBe(false);
  });

  it("syncing reflects the syncing state", () => {
    activityState.syncing = true;
    expect(activityState.syncing).toBe(true);
    activityState.syncing = false;
    expect(activityState.syncing).toBe(false);
  });
});

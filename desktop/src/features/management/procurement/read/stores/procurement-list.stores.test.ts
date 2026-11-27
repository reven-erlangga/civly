import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { get } from "svelte/store";

const { mockInvoke } = vi.hoisted(() => ({ mockInvoke: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
}));

import {
  PROCUREMENT_PAGE_SIZE,
  createProcurementListStore,
  _resetProcurementListStore,
} from "./procurement-list.stores";

function procurement(id: string, name: string, status = "Active") {
  return {
    id,
    name,
    code: id,
    status,
    priority: "Medium",
    budget: 0,
  };
}

describe("procurement-list.stores", () => {
  beforeEach(() => {
    (window as any).__TAURI_INTERNALS__ = {};
    mockInvoke.mockReset();
    _resetProcurementListStore();
  });

  afterEach(() => {
    delete (window as any).__TAURI_INTERNALS__;
    vi.useRealTimers();
  });

  it("loads a page and exposes global stats", async () => {
    mockInvoke.mockResolvedValue({
      items: [procurement("p1", "Road")],
      total: 12,
      activeCount: 5,
      completedCount: 4,
    });

    const store = createProcurementListStore();
    await store.load(true);

    expect(mockInvoke).toHaveBeenCalledWith("list_procurements_page", {
      limit: PROCUREMENT_PAGE_SIZE,
      offset: 0,
      search: null,
      status: null,
    });
    expect(get(store.items)).toHaveLength(1);
    expect(get(store.total)).toBe(12);
    expect(get(store.activeCount)).toBe(5);
    expect(get(store.completedCount)).toBe(4);
  });

  it("sends the status filter to SQL", async () => {
    mockInvoke.mockResolvedValue({
      items: [],
      total: 0,
      activeCount: 5,
      completedCount: 4,
    });

    const store = createProcurementListStore();
    store.setStatus("Completed");
    await vi.waitFor(() => expect(mockInvoke).toHaveBeenCalled());

    expect(mockInvoke).toHaveBeenLastCalledWith("list_procurements_page", {
      limit: PROCUREMENT_PAGE_SIZE,
      offset: 0,
      search: null,
      status: "Completed",
    });
  });
});

import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";

vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fade: identity, fly: identity };
});

const m = vi.hoisted(() => {
  const makeStore = <T,>(init: T) => {
    let value = init;
    const subs = new Set<(v: T) => void>();
    return {
      subscribe(fn: (v: T) => void) { fn(value); subs.add(fn); return () => subs.delete(fn); },
      set(v: T) { value = v; subs.forEach((f) => f(value)); },
      update(fn: (v: T) => T) { value = fn(value); subs.forEach((f) => f(value)); },
      peek() { return value; },
    };
  };
  const store = makeStore({ items: [], isLoading: false, error: null as string | null });
  return {
    store,
    setLoading: vi.fn(),
    setError: vi.fn(),
    setItems: vi.fn(),
    removeItem: vi.fn(),
    fetchTrashItems: vi.fn(),
    restoreItem: vi.fn().mockResolvedValue(undefined),
    permanentDelete: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock("../../stores/trash.stores", () => ({
  trashStore: {
    subscribe: m.store.subscribe,
    setLoading: m.setLoading,
    setError: m.setError,
    setItems: m.setItems,
    removeItem: m.removeItem,
  },
}));

vi.mock("../../services/trash.service", () => ({
  fetchTrashItems: m.fetchTrashItems,
  restoreItem: m.restoreItem,
  permanentDelete: m.permanentDelete,
}));

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: { serverUrl: "http://x/graphql" },
}));

vi.mock("$lib/stores/confirm.stores.svelte", () => ({
  askConfirm: vi.fn().mockResolvedValue(true),
}));

import TrashList from "../TrashList.svelte";

const items = [
  { id: "t1", name: "Dokumen Lama", type: "procurement", deletedAt: "2026-08-01T00:00:00Z" },
  { id: "t2", name: "Ticket", type: "ticket", deletedAt: "2026-08-02T00:00:00Z" },
];

describe("TrashList", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    m.fetchTrashItems.mockResolvedValue(items);
    m.store.set({ items: [], isLoading: false, error: null });
  });

  it("loads and renders trash items on mount", async () => {
    m.fetchTrashItems.mockResolvedValue(items);
    render(TrashList);
    await tick();
    await tick();
    expect(m.fetchTrashItems).toHaveBeenCalled();
    expect(screen.getByText("Dokumen Lama")).toBeTruthy();
    expect(screen.getByText("Ticket")).toBeTruthy();
  });

  it("renders empty state when no items", async () => {
    m.fetchTrashItems.mockResolvedValue([]);
    render(TrashList);
    await tick();
    await tick();
    expect(screen.getByText(/Tempat sampah kosong/)).toBeTruthy();
  });

  it("restores an item", async () => {
    m.fetchTrashItems.mockResolvedValue(items);
    render(TrashList);
    await tick();
    await tick();
    const restoreButtons = screen.getAllByText("Pulihkan");
    await fireEvent.click(restoreButtons[0]);
    await tick();
    expect(m.restoreItem).toHaveBeenCalledWith("http://x/graphql", "t1");
  });
});

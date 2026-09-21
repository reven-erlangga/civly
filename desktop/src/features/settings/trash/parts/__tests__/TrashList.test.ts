import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";

vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fade: identity, fly: identity };
});

const mockFetchTrashItems = vi.hoisted(() => vi.fn());
const mockRestoreItem = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockPermanentDelete = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

vi.mock("../../services/trash.service", () => ({
  fetchTrashItems: (...args: any[]) => mockFetchTrashItems(...args),
  restoreItem: (...args: any[]) => mockRestoreItem(...args),
  permanentDelete: (...args: any[]) => mockPermanentDelete(...args),
}));

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: { serverUrl: "http://x/graphql" },
}));

vi.mock("$lib/stores/confirm.stores.svelte", () => ({
  askConfirm: vi.fn().mockResolvedValue(true),
}));

import TrashList from "../TrashList.svelte";
import { trashStore } from "../../stores/trash.stores";

const items = [
  { id: "t1", name: "Dokumen Lama", type: "procurement", deletedAt: "2026-08-01T00:00:00Z" },
  { id: "t2", name: "Ticket", type: "ticket", deletedAt: "2026-08-02T00:00:00Z" },
];

describe("TrashList", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    mockFetchTrashItems.mockResolvedValue(items);
    trashStore.reset();
  });

  it("loads and renders trash items on mount", async () => {
    mockFetchTrashItems.mockResolvedValue(items);
    render(TrashList);
    await tick();
    await tick();
    expect(mockFetchTrashItems).toHaveBeenCalled();
    expect(screen.getByText("Dokumen Lama")).toBeTruthy();
    expect(screen.getByText("Ticket")).toBeTruthy();
  });

  it("renders empty state when no items", async () => {
    mockFetchTrashItems.mockResolvedValue([]);
    render(TrashList);
    await tick();
    await tick();
    expect(screen.getByText(/Tempat sampah kosong/)).toBeTruthy();
  });

  it("restores an item", async () => {
    mockFetchTrashItems.mockResolvedValue(items);
    render(TrashList);
    await tick();
    await tick();
    const restoreButtons = screen.getAllByText("Pulihkan");
    await fireEvent.click(restoreButtons[0]);
    await tick();
    expect(mockRestoreItem).toHaveBeenCalledWith("http://x/graphql", "t1");
  });
});

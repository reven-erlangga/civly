import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";

vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fade: identity, fly: identity, slide: identity };
});

vi.mock("$lib/layouts/MainLayout.svelte", async () => {
  const mod = await import("@shared/test/MockMainLayout.svelte");
  return { default: mod.default };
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
  const store = makeStore({
    loading: false, error: null as string | null,
    data: [
      { id: "1", action: "create", type: "success", displayTitle: "Membuat Data", description: "Budi membuat data", projectName: "Proyek A", entityType: "Project", displayDate: "01 Agu" },
    ],
  });
  return { store, loadFilteredActivities: vi.fn() };
});

vi.mock("../../stores/filtered-activities.stores", () => ({
  filteredActivities: m.store,
  loadFilteredActivities: m.loadFilteredActivities,
}));

import ActivityLogList from "../ActivityLogList.svelte";

describe("ActivityLogList", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("calls loadFilteredActivities on mount", async () => {
    render(ActivityLogList);
    await tick();
    expect(m.loadFilteredActivities).toHaveBeenCalled();
  });

  it("renders activity displayTitle rows", async () => {
    render(ActivityLogList);
    await tick();
    expect(screen.getAllByText("Membuat Data").length).toBeGreaterThan(0);
  });

  it("renders search input", async () => {
    render(ActivityLogList);
    await tick();
    expect(screen.getByPlaceholderText("Cari aktivitas...")).toBeTruthy();
  });

  it("renders filter tabs", async () => {
    render(ActivityLogList);
    await tick();
    expect(screen.getAllByText(/Success/).length).toBeGreaterThan(0);
  });
});

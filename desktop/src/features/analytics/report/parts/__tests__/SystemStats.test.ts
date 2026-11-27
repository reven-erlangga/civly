import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";

vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fade: identity, fly: identity };
});

vi.mock("$lib/layouts/MainLayout.svelte", async () => {
  const mod = await import("@shared/test/MockMainLayout.svelte");
  return { default: mod.default };
});

const m = vi.hoisted(() => ({
  serverUrl: "http://127.0.0.1:8080",
  setServerUrl: vi.fn(),
}));

vi.mock("$lib/stores/ui/ui.svelte", () => ({
  uiState: {
    get serverUrl() { return m.serverUrl; },
  },
}));

import SystemStats from "../SystemStats.svelte";

describe("SystemStats", () => {
  afterEach(() => {
    cleanup();
    m.serverUrl = "http://127.0.0.1:8080";
    vi.restoreAllMocks();
  });

  it("renders the report title", async () => {
    render(SystemStats);
    await tick();
    expect(screen.getByText("Statistik Sistem")).toBeTruthy();
  });

  it("shows server-url-not-set message when serverUrl empty and test clicked", async () => {
    m.serverUrl = "";
    render(SystemStats);
    await tick();
    await fireEvent.click(screen.getByRole("button", { name: /uji latensi|testLatency/i }));
    expect(screen.getAllByText(/Belum diatur/).length).toBeGreaterThan(0);
  });

  it("performs a network test when serverUrl configured", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    render(SystemStats);
    await tick();
    const btn = screen.getByRole("button", { name: /uji latensi|testLatency/i });
    await fireEvent.click(btn);
    await new Promise((r) => setTimeout(r, 20));
    expect(fetch).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

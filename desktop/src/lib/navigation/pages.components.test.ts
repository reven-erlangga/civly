import { describe, it, expect, vi, beforeEach } from "vitest";

// Stub two page chunks so the loader can be tested without compiling every
// route (the real chunks are verified by `pnpm build`).
vi.mock("../../routes/+page.svelte", () => ({
  default: { page: "dashboard" },
}));
vi.mock("../../routes/settings/+page.svelte", () => ({
  default: { page: "settings" },
}));

import {
  _resetPageComponentCache,
  getCachedPageComponent,
  loadPageComponent,
  prefetchPageComponent,
} from "./pages.components";

describe("page component loader", () => {
  beforeEach(() => {
    _resetPageComponentCache();
  });

  it("loads a page once and caches it", async () => {
    expect(getCachedPageComponent("dashboard")).toBeNull();

    const first = await loadPageComponent("dashboard");
    expect(first).toEqual({ page: "dashboard" });
    expect(getCachedPageComponent("dashboard")).toBe(first);

    const second = await loadPageComponent("dashboard");
    expect(second).toBe(first);
  });

  it("shares one import for concurrent loads", async () => {
    const [a, b] = await Promise.all([
      loadPageComponent("dashboard"),
      loadPageComponent("dashboard"),
    ]);

    expect(a).toBe(b);
  });

  it("prefetch warms the cache without rendering", async () => {
    prefetchPageComponent("settings");

    await vi.waitFor(() => {
      expect(getCachedPageComponent("settings")).toEqual({ page: "settings" });
    });
  });
});

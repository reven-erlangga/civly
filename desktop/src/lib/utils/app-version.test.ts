import { describe, it, expect, vi } from "vitest";

const { mockGetVersion } = vi.hoisted(() => ({ mockGetVersion: vi.fn() }));

vi.mock("@tauri-apps/api/app", () => ({
  getVersion: (...args: unknown[]) => mockGetVersion(...args),
}));

import { formatAppVersion, getCachedAppVersion, loadAppVersion } from "./app-version";
import pkg from "../../../package.json";

describe("app-version", () => {
  it("falls back to package.json outside the Tauri shell", async () => {
    mockGetVersion.mockRejectedValueOnce(new Error("not tauri"));
    await expect(loadAppVersion()).resolves.toBe(pkg.version);
    expect(getCachedAppVersion()).toBe(pkg.version);
  });

  it("formats versions with a leading v exactly once", () => {
    expect(formatAppVersion("0.2.0-beta.1")).toBe("v0.2.0-beta.1");
    expect(formatAppVersion("v0.2.0")).toBe("v0.2.0");
  });
});

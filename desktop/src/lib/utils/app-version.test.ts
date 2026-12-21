import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const { mockGetVersion } = vi.hoisted(() => ({ mockGetVersion: vi.fn() }));

vi.mock("@tauri-apps/api/app", () => ({
  getVersion: (...args: unknown[]) => mockGetVersion(...args),
}));

import { formatAppVersion, getCachedAppVersion, loadAppVersion } from "./app-version";

const pkg = JSON.parse(
  readFileSync(join(process.cwd(), "package.json"), "utf8"),
) as { version: string };

describe("app-version", () => {
  it("falls back to the build-time version outside the Tauri shell", async () => {
    mockGetVersion.mockRejectedValueOnce(new Error("not tauri"));
    const version = await loadAppVersion();
    expect(version).toBeTruthy();
    expect(getCachedAppVersion()).toBe(version);
    expect(pkg.version).toBeTruthy();
  });

  it("formats versions with a leading v exactly once", () => {
    expect(formatAppVersion("0.2.0-beta.1")).toBe("v0.2.0-beta.1");
    expect(formatAppVersion("v0.2.0")).toBe("v0.2.0");
  });
});

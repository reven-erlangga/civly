import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockCheck = vi.fn();
const mockDownloadAndInstall = vi.fn();

vi.mock("@tauri-apps/plugin-updater", () => ({
  check: () => mockCheck(),
}));

// The Update object passed to the store is created inside checkForUpdates via
// the `update` returned from check(). We capture it through mockCheck's return.
import { updaterStore } from "./updater.stores";

describe("UpdaterStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    updaterStore.reset();
  });

  it("starts in idle state", () => {
    expect(get(updaterStore.current).status).toBe("idle");
  });

  it("reports up-to-date when check returns null", async () => {
    mockCheck.mockResolvedValue(null);
    await updaterStore.checkForUpdates();
    expect(get(updaterStore.current).status).toBe("up-to-date");
  });

  it("reports available when check returns an update", async () => {
    mockCheck.mockResolvedValue({ version: "1.1.0" });
    await updaterStore.checkForUpdates();
    const s = get(updaterStore.current);
    expect(s.status).toBe("available");
    if (s.status === "available") expect(s.update.version).toBe("1.1.0");
  });

  it("sets checking while awaiting check", async () => {
    let resolveCheck: (v: unknown) => void;
    mockCheck.mockReturnValue(
      new Promise((resolve) => {
        resolveCheck = resolve;
      }),
    );
    const promise = updaterStore.checkForUpdates();
    expect(get(updaterStore.current).status).toBe("checking");
    resolveCheck!(null);
    await promise;
    expect(get(updaterStore.current).status).toBe("up-to-date");
  });

  it("records error when check fails", async () => {
    mockCheck.mockRejectedValue(new Error("network down"));
    await updaterStore.checkForUpdates();
    const s = get(updaterStore.current);
    expect(s.status).toBe("error");
    if (s.status === "error") expect(s.message).toBe("network down");
  });

  it("downloadAndInstall transitions through installing", async () => {
    mockCheck.mockResolvedValue({
      version: "1.1.0",
      downloadAndInstall: (cb: (e: any) => void) => {
        cb({ event: "Started", data: { contentLength: 100 } });
        cb({ event: "Finished", data: {} });
        return Promise.resolve();
      },
    });
    await updaterStore.checkForUpdates();
    await updaterStore.downloadAndInstall();
    expect(get(updaterStore.current).status).toBe("installing");
  });

  it("tracks download progress", async () => {
    mockCheck.mockResolvedValue({
      version: "1.1.0",
      downloadAndInstall: (cb: (e: any) => void) => {
        cb({ event: "Started", data: { contentLength: 100 } });
        cb({ event: "Progress", data: { chunkLength: 40 } });
        return new Promise((resolve) => {
          // leave pending; progress state is observable here
          setTimeout(resolve, 5);
        });
      },
    });
    await updaterStore.checkForUpdates();
    const p = updaterStore.downloadAndInstall();
    // Give the event loop a tick so the Started/Progress events fire.
    await new Promise((r) => setTimeout(r, 0));
    const s = get(updaterStore.current);
    expect(s.status).toBe("downloading");
    if (s.status === "downloading") expect(s.progress).toBe(40);
    await p;
  });

  it("records error when download fails", async () => {
    mockCheck.mockResolvedValue({
      version: "1.1.0",
      downloadAndInstall: () => Promise.reject(new Error("no space")),
    });
    await updaterStore.checkForUpdates();
    await updaterStore.downloadAndInstall();
    const s = get(updaterStore.current);
    expect(s.status).toBe("error");
    if (s.status === "error") expect(s.message).toBe("no space");
  });

  it("reset returns to idle", () => {
    updaterStore.reset();
    expect(get(updaterStore.current).status).toBe("idle");
  });
});

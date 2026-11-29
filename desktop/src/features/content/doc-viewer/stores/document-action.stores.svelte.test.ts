import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectFile } from "$lib/stores/projects/projects.svelte";

const mockShow = vi.fn();

vi.mock("$lib/stores/toast/toast.svelte", () => ({
  toastState: { show: (...args: any[]) => mockShow(...args) },
}));
vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

import {
  documentActionStore,
  shareDocumentWithFeedback,
} from "./document-action.stores.svelte";

const FILE = {
  name: "kontrak.pdf",
  size: "1 MB",
  type: "PDF",
  uploadedAt: "2026-07-02",
  url: "https://example.test/kontrak.pdf",
} as ProjectFile;

describe("shareDocumentWithFeedback", () => {
  beforeEach(() => {
    mockShow.mockClear();
    documentActionStore.response.data = {
      isDownloading: false,
      isPrinting: false,
      isSharing: false,
      shareUrl: null,
    };
    documentActionStore.response.meta = { loading: false, status: "idle", message: "" };
    // jsdom has no navigator.share: the store falls back to the clipboard.
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows a success toast when the link is copied", async () => {
    await shareDocumentWithFeedback(FILE);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(FILE.url);
    expect(mockShow).toHaveBeenCalledWith(
      "Tautan dokumen berhasil disalin ke clipboard.",
      "success",
    );
    expect(documentActionStore.response.data?.isSharing).toBe(false);
  });

  it("shows an error toast when the clipboard is blocked", async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("blocked")) },
    });

    await shareDocumentWithFeedback(FILE);

    expect(mockShow).toHaveBeenCalledWith("Gagal menyalin tautan.", "error");
  });

  it("stays silent when there is nothing to report", async () => {
    documentActionStore.response.data = undefined;

    await shareDocumentWithFeedback(FILE);

    expect(mockShow).not.toHaveBeenCalled();
  });
});

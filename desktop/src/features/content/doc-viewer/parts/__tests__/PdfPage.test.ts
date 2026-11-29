import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/svelte";
import PdfPage from "../PdfPage.svelte";
import type { ProjectFile } from "$lib/stores/projects/projects.svelte";

function makeFile(name: string, content: string, size = "1 MB"): ProjectFile {
  return {
    name,
    type: "PDF",
    size,
    uploadedAt: "2026-01-01",
    content,
  } as ProjectFile;
}

const DATA_PDF = "data:application/pdf;base64,JVBERi0xLjQKJcfsj6IKMSAwIG9iago8PC9UeXBlL0NhdGFsb2c+PgplbmRvYmoK";

describe("PdfPage", () => {
  beforeEach(() => {
    Object.assign(URL, {
      createObjectURL: vi.fn(() => "blob:mock-pdf"),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders the content of the current file", () => {
    render(PdfPage, { props: { file: makeFile("kontrak-a.pdf", "ISI DOKUMEN A") } });

    expect(screen.getByText(/ISI DOKUMEN A/)).toBeTruthy();
  });

  // Regression: the workspace reuses one PdfPage instance across preview tabs.
  it("follows the file prop instead of keeping the first document", async () => {
    const { rerender } = render(PdfPage, {
      props: { file: makeFile("kontrak-a.pdf", "ISI DOKUMEN A") },
    });
    expect(screen.getByText(/ISI DOKUMEN A/)).toBeTruthy();

    await rerender({ file: makeFile("kontrak-b.pdf", "ISI DOKUMEN B", "2 MB") });

    expect(screen.getByText(/ISI DOKUMEN B/)).toBeTruthy();
    expect(screen.queryByText(/ISI DOKUMEN A/)).toBeNull();
  });

  // Regression: locally uploaded PDFs only carry a data: URL in `content`,
  // which used to fall back to the synthetic "DOKUMEN LAMPIRAN" page.
  it("renders an uploaded data: PDF in the embedded viewer", async () => {
    const { container } = render(PdfPage, {
      props: { file: makeFile("receipt.pdf", DATA_PDF) },
    });

    await waitFor(() => expect(container.querySelector("iframe")).toBeTruthy());
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe("blob:mock-pdf");
    expect(screen.queryByText(/DOKUMEN LAMPIRAN/)).toBeNull();
  });
});

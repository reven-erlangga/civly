import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import FileUploader from "../FileUploader.svelte";

describe("FileUploader", () => {
  afterEach(() => cleanup());

  const files = [
    { id: "f1", name: "a.pdf", type: "PDF", size: "10 KB" },
    { id: "f2", name: "b.docx", type: "DOCX", size: "20 KB", url: "http://x/doc" },
  ];

  it("renders title with file count", () => {
    render(FileUploader, { props: { files } });
    expect(screen.getByText(/Dokumen & Berkas \(2\)/)).toBeTruthy();
  });

  it("renders file names", () => {
    render(FileUploader, { props: { files } });
    expect(screen.getByText("a.pdf")).toBeTruthy();
    expect(screen.getByText("b.docx")).toBeTruthy();
  });

  it("renders empty state when no files", () => {
    render(FileUploader, { props: { files: [] } });
    expect(screen.getByText(/Belum ada dokumen/)).toBeTruthy();
  });

  it("renders uploading status when isUploading", () => {
    render(FileUploader, { props: { files: [], isUploading: true, uploadStatus: "Mengunggah..." } });
    expect(screen.getByText("Mengunggah...")).toBeTruthy();
  });

  it("renders dropzone text when idle", () => {
    render(FileUploader, { props: { files: [] } });
    expect(screen.getByText(/Seret & lepas/)).toBeTruthy();
  });

  it("shows pin button only for files without url", () => {
    const onTogglePin = vi.fn();
    render(FileUploader, { props: { files, onTogglePin } });
    // file without url has a pin/unpin button
    const pinButtons = screen.getAllByTitle(/pin|unpin/i);
    expect(pinButtons.length).toBe(1);
  });

  it("calls onTogglePin when pin clicked", async () => {
    const onTogglePin = vi.fn();
    render(FileUploader, { props: { files, onTogglePin } });
    await fireEvent.click(screen.getAllByTitle(/pin|unpin/i)[0]);
    expect(onTogglePin).toHaveBeenCalledWith(files[0]);
  });

  it("calls onOpenFile when open clicked", async () => {
    const onOpenFile = vi.fn();
    render(FileUploader, { props: { files, onOpenFile } });
    await fireEvent.click(screen.getAllByTitle(/Buka Berkas/)[0]);
    expect(onOpenFile).toHaveBeenCalled();
  });

  it("calls onDeleteFile when delete clicked", async () => {
    const onDeleteFile = vi.fn();
    render(FileUploader, { props: { files, onDeleteFile } });
    await fireEvent.click(screen.getAllByTitle(/Hapus/)[0]);
    expect(onDeleteFile).toHaveBeenCalledWith(files[0]);
  });
});

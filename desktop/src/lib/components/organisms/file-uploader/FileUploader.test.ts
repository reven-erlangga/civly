import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import FileUploader from "./Index.svelte";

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

  it("renders no empty state section when no files", () => {
    render(FileUploader, { props: { files: [] } });
    expect(screen.queryByText(/Belum ada dokumen/)).toBeNull();
  });

  it("animates dropzone while dragging files over", async () => {
    render(FileUploader, { props: { files: [] } });
    const zone = screen.getByText(/Seret & lepas/).closest("label")!;
    await fireEvent.dragOver(zone, { dataTransfer: { types: ["Files"] } });
    expect(zone.className).toContain("bg-(--accent)/10");
    expect(zone.querySelector(".animate-bounce")).not.toBeNull();
    await fireEvent.dragLeave(zone, { relatedTarget: null });
    expect(zone.className).not.toContain("bg-(--accent)/10");
  });

  it("ignores non-file drags", async () => {
    render(FileUploader, { props: { files: [] } });
    const zone = screen.getByText(/Seret & lepas/).closest("label")!;
    await fireEvent.dragOver(zone, { dataTransfer: { types: ["text/plain"] } });
    expect(zone.className).not.toContain("bg-(--accent)/10");
  });

  it("resets highlight when drop lands anywhere in the window", async () => {
    render(FileUploader, { props: { files: [] } });
    const zone = screen.getByText(/Seret & lepas/).closest("label")!;
    await fireEvent.dragOver(zone, { dataTransfer: { types: ["Files"] } });
    expect(zone.className).toContain("bg-(--accent)/10");
    await fireEvent.drop(window, { dataTransfer: { types: [], files: [] } });
    expect(zone.className).not.toContain("bg-(--accent)/10");
  });

  it("wraps the file input in a label so clicking opens the picker natively", () => {
    render(FileUploader, { props: { files: [] } });
    const zone = screen.getByText(/Seret & lepas/).closest("label")!;
    expect(zone.tagName).toBe("LABEL");
    expect(zone.querySelector('input[type="file"]')).not.toBeNull();
  });

  it("opens file picker on keyboard activation", async () => {
    const spy = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    render(FileUploader, { props: { files: [] } });
    await fireEvent.keyDown(screen.getByText(/Seret & lepas/).closest("label")!, { key: "Enter" });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("calls onUpload when files are dropped on dropzone", async () => {
    const onUpload = vi.fn();
    render(FileUploader, { props: { files: [], onUpload } });
    const zone = screen.getByText(/Seret & lepas/).closest("label")!;
    const file = new File(["x"], "drop.pdf", { type: "application/pdf" });
    await fireEvent.drop(zone, { dataTransfer: { files: [file] } });
    expect(onUpload).toHaveBeenCalledWith([file]);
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

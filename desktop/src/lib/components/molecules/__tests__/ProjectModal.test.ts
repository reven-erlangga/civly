import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";

vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fly: identity, fade: identity };
});

import ProjectModal from "../ProjectModal.svelte";

const project = {
  id: "p1", code: "PRJ-1", name: "Jembatan", description: "desc", budget: 1000000,
  deadline: "2026-08-20", status: "active", priority: "high",
  serviceProvider: "PT X", notes: "n",
};

describe("ProjectModal", () => {
  afterEach(() => cleanup());

  it("renders create title when no project", async () => {
    render(ProjectModal, { props: { open: true, onSave: vi.fn() } });
    await tick();
    expect(screen.getByText("Proyek Baru")).toBeTruthy();
  });

  it("renders edit title with code when project provided", async () => {
    render(ProjectModal, { props: { open: true, project, onSave: vi.fn() } });
    await tick();
    expect(screen.getByText("Edit Proyek")).toBeTruthy();
    expect(screen.getByText(/PRJ-1/)).toBeTruthy();
  });

  it("does not render name field when closed", async () => {
    render(ProjectModal, { props: { open: false, onSave: vi.fn() } });
    await tick();
    expect(screen.queryByText("Nama Proyek")).toBeNull();
  });

  it("renders name field when open", async () => {
    render(ProjectModal, { props: { open: true, onSave: vi.fn() } });
    await tick();
    expect(screen.getByPlaceholderText(/Pembangunan Jembatan/i)).toBeTruthy();
  });

  it("pre-populates fields when editing", async () => {
    render(ProjectModal, { props: { open: true, project, onSave: vi.fn() } });
    await tick();
    const nameInput = screen.getByPlaceholderText(/Pembangunan Jembatan/i) as HTMLInputElement;
    expect(nameInput.value).toBe("Jembatan");
  });

  it("calls onSave when submitting on last step", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(ProjectModal, { props: { open: true, project, onSave } });
    await tick();
    // Navigate to last step via Lanjut
    await fireEvent.click(screen.getByRole("button", { name: /lanjut|next/i }));
    await tick();
    await fireEvent.click(screen.getByRole("button", { name: /simpan data|save/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
    const arg = onSave.mock.calls[0][0];
    expect(arg.budget).toBe(1000000);
  });
});

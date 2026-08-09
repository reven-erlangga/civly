import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import WizardStep from "../WizardStep.svelte";

describe("WizardStep", () => {
  afterEach(() => cleanup());

  const steps = ["Satu", "Dua", "Tiga"];

  it("renders all step labels", () => {
    render(WizardStep, { props: { steps, current: 0 } });
    expect(screen.getByText("Satu")).toBeTruthy();
    expect(screen.getByText("Dua")).toBeTruthy();
    expect(screen.getByText("Tiga")).toBeTruthy();
  });

  it("shows Lanjut (next) on non-last step", async () => {
    const onnext = vi.fn();
    render(WizardStep, { props: { steps, current: 0, onnext } });
    await fireEvent.click(screen.getByRole("button", { name: /lanjut|next/i }));
    expect(onnext).toHaveBeenCalled();
  });

  it("shows Simpan Data (submit) on last step", async () => {
    const onsubmit = vi.fn();
    render(WizardStep, { props: { steps, current: 2, onsubmit } });
    await fireEvent.click(screen.getByRole("button", { name: /simpan data|save/i }));
    expect(onsubmit).toHaveBeenCalled();
  });

  it("shows Kembali (back) on non-first step", async () => {
    const onback = vi.fn();
    render(WizardStep, { props: { steps, current: 1, onback } });
    await fireEvent.click(screen.getByRole("button", { name: /kembali|back/i }));
    expect(onback).toHaveBeenCalled();
  });

  it("does not show Kembali on first step", () => {
    render(WizardStep, { props: { steps, current: 0 } });
    expect(screen.queryByRole("button", { name: /kembali|back/i })).toBeNull();
  });
});

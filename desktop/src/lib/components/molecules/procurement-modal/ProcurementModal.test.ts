import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";

vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fly: identity, fade: identity };
});

const m = vi.hoisted(() => {
  // Minimal readable store (no external imports allowed in vi.hoisted).
  const makeStore = <T,>(init: T) => {
    let value = init;
    const subs = new Set<(v: T) => void>();
    return {
      subscribe(fn: (v: T) => void) { fn(value); subs.add(fn); return () => subs.delete(fn); },
      set(v: T) { value = v; subs.forEach((f) => f(value)); },
      update(fn: (v: T) => T) { this.set(fn(value)); },
      peek() { return value; },
    };
  };
  const data = makeStore({
    name: "", description: "", serviceProvider: "", priority: "Medium",
    category: "", currency: "IDR", location: "", progress: 0, budget: 0,
    officerName: "", officerTitle: "", officerPhone: "", officerEmail: "",
  });
  const step = makeStore(0);
  const errors = makeStore<Record<string, string>>({});
  const status = makeStore("idle");
  const message = makeStore("");
  const isLoading = makeStore(false);
  return {
    data, step, errors, status, message, isLoading,
    updateField: vi.fn((field: string, value: string | number) => {
      data.update((d) => ({ ...d, [field]: value }));
    }),
    startCreate: vi.fn(),
    startEdit: vi.fn(),
    nextStep: vi.fn(),
    prevStep: vi.fn(),
    submitForm: vi.fn().mockResolvedValue(null),
    dismissAlert: vi.fn(),
  };
});

vi.mock("../../../../shared/stores/procurement-form.stores", () => ({
  createProcurementFormStore: () => ({
    data: m.data, step: m.step, errors: m.errors, status: m.status,
    message: m.message, isLoading: m.isLoading,
    updateField: m.updateField, startCreate: m.startCreate, startEdit: m.startEdit,
    nextStep: m.nextStep, prevStep: m.prevStep, submitForm: m.submitForm,
    dismissAlert: m.dismissAlert,
  }),
}));

vi.mock("../../../../features/management/procurement/read/stores/procurement-fetch.stores", () => ({
  createProcurementFetchStore: () => ({}),
}));

import ProcurementModal from "./Index.svelte";

describe("ProcurementModal", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    m.data.set({ ...m.data.peek(), name: "", budget: 0, officerName: "", officerTitle: "", description: "" });
    m.step.set(0);
    m.message.set("");
    m.status.set("idle");
    m.isLoading.set(false);
  });

  it("renders modal with create title when show is true", async () => {
    render(ProcurementModal, { props: { show: true } });
    await tick();
    expect(screen.getByText("Buat Pengadaan Baru")).toBeTruthy();
    expect(m.startCreate).toHaveBeenCalled();
  });

  it("renders edit title and starts edit when editProcurement provided", async () => {
    render(ProcurementModal, {
      props: { show: true, editProcurement: { id: "x", name: "X", budget: 1 } as any },
    });
    await tick();
    expect(screen.getByText("Edit Pengadaan")).toBeTruthy();
    expect(m.startEdit).toHaveBeenCalled();
  });

  it("does not start form when show is false", async () => {
    render(ProcurementModal, { props: { show: false } });
    await tick();
    expect(m.startCreate).not.toHaveBeenCalled();
  });

  it("renders step 0 fields (name input)", async () => {
    render(ProcurementModal, { props: { show: true } });
    await tick();
    expect(screen.getByPlaceholderText(/Pembangunan Jembatan/i)).toBeTruthy();
  });

  it("calls updateField on name input", async () => {
    render(ProcurementModal, { props: { show: true } });
    await tick();
    const input = screen.getByPlaceholderText(/Pembangunan Jembatan/i);
    await fireEvent.input(input, { target: { value: "Jembatan Baru" } });
    expect(m.updateField).toHaveBeenCalledWith("name", "Jembatan Baru");
  });

  it("displays alert message when present", async () => {
    m.message.set("Ada error");
    m.status.set("error");
    render(ProcurementModal, { props: { show: true } });
    await tick();
    expect(screen.getByText("Ada error")).toBeTruthy();
  });

  it("calls nextStep via Lanjut button on step 0", async () => {
    render(ProcurementModal, { props: { show: true } });
    await tick();
    await fireEvent.click(screen.getByRole("button", { name: /lanjut|next/i }));
    expect(m.nextStep).toHaveBeenCalled();
  });

  it("calls submitForm via Simpan Data on last step", async () => {
    m.step.set(2);
    render(ProcurementModal, { props: { show: true } });
    await tick();
    const submitBtn = screen.getByRole("button", { name: /simpan data|save/i });
    await fireEvent.click(submitBtn);
    expect(m.submitForm).toHaveBeenCalled();
  });
});

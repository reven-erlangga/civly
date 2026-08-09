import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";

vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fade: identity, fly: identity };
});

import TicketModal from "../TicketModal.svelte";

function makeStore<T>(init: T) {
  let value = init;
  const subs = new Set<(v: T) => void>();
  return {
    subscribe(fn: (v: T) => void) { fn(value); subs.add(fn); return () => subs.delete(fn); },
    set(v: T) { value = v; subs.forEach((f) => f(value)); },
    update(fn: (v: T) => T) { value = fn(value); subs.forEach((f) => f(value)); },
    peek() { return value; },
  };
}

function makeStores(over: any = {}) {
  const data = makeStore({ title: "", description: "", priority: undefined as any, status: "OPEN" });
  const ticketStore = {
    showModal: makeStore(true),
    closeModal: vi.fn(),
  };
  const ticketFormStore = {
    editingTicket: makeStore(null as any),
    isLoading: makeStore(false),
    status: makeStore("idle"),
    message: makeStore(""),
    data,
    submitForm: vi.fn().mockResolvedValue(true),
  };
  Object.assign(ticketFormStore, over);
  return { ticketStore, ticketFormStore, data };
}

describe("TicketModal", () => {
  afterEach(() => cleanup());

  it("renders create title when no editing ticket", async () => {
    const { ticketStore, ticketFormStore } = makeStores();
    render(TicketModal, { props: { ticketStore, ticketFormStore, mode: "create" } });
    await tick();
    expect(screen.getByText("Buat Ticket Support Baru")).toBeTruthy();
  });

  it("renders edit title when editing ticket", async () => {
    const { ticketStore, ticketFormStore } = makeStores();
    ticketFormStore.editingTicket.set({ id: "T-1" });
    render(TicketModal, { props: { ticketStore, ticketFormStore, mode: "edit" } });
    await tick();
    expect(screen.getByText(/Edit Ticket - T-1/)).toBeTruthy();
  });

  it("renders title input", async () => {
    const { ticketStore, ticketFormStore } = makeStores();
    render(TicketModal, { props: { ticketStore, ticketFormStore, mode: "create" } });
    await tick();
    expect(screen.getByPlaceholderText(/AC Mati/)).toBeTruthy();
  });

  it("calls submitForm on submit with non-empty title", async () => {
    const { ticketStore, ticketFormStore, data } = makeStores();
    data.set({ title: "AC rusak", description: "", priority: undefined, status: "OPEN" });
    render(TicketModal, { props: { ticketStore, ticketFormStore, mode: "create" } });
    await tick();
    const submitBtn = screen.getByRole("button", { name: /simpan laporan|save/i });
    await fireEvent.click(submitBtn);
    expect(ticketFormStore.submitForm).toHaveBeenCalled();
  });

  it("closes modal on cancel", async () => {
    const { ticketStore, ticketFormStore } = makeStores();
    render(TicketModal, { props: { ticketStore, ticketFormStore, mode: "create" } });
    await tick();
    await fireEvent.click(screen.getByRole("button", { name: /batal|cancel/i }));
    expect(ticketStore.closeModal).toHaveBeenCalled();
  });

  it("shows error alert when status is error", async () => {
    const { ticketStore, ticketFormStore } = makeStores();
    ticketFormStore.status.set("error");
    ticketFormStore.message.set("Gagal");
    render(TicketModal, { props: { ticketStore, ticketFormStore, mode: "create" } });
    await tick();
    expect(screen.getByText("Gagal")).toBeTruthy();
  });
});

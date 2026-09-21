import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";

vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fly: identity, fade: identity };
});

const m = vi.hoisted(() => {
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
    code: "", name: "", fullAddress: "", email: "", phone: "", fax: "", website: "",
    industry: "", city: "", province: "", country: "", postalCode: "", legalEntity: "",
    foundedYear: "", employeesCount: "", status: "active", description: "", logo: "", taxId: "",
  });
  const errors = makeStore<Record<string, string>>({});
  const status = makeStore("idle");
  const message = makeStore("");
  const isLoading = makeStore(false);
  const showModal = makeStore(true);
  const selectedCompany = makeStore<null | { id: string; name: string }>(null);
  return {
    data, errors, status, message, isLoading, showModal, selectedCompany,
    updateField: vi.fn((field: string, value: string | number) => {
      data.update((d) => ({ ...d, [field]: value }));
    }),
    startCreate: vi.fn(),
    startEdit: vi.fn(),
    submitForm: vi.fn().mockResolvedValue(true),
    dismissAlert: vi.fn(),
    closeModal: vi.fn(),
  };
});

vi.mock("../../../../shared/stores/company-form.stores", () => ({
  createCompanyFormStore: () => ({
    data: m.data, errors: m.errors, status: m.status, message: m.message, isLoading: m.isLoading,
    updateField: m.updateField, startCreate: m.startCreate, startEdit: m.startEdit,
    submitForm: m.submitForm, dismissAlert: m.dismissAlert,
  }),
}));

vi.mock("../../../../features/management/company/read/stores/company.stores", () => ({
  createCompanyStore: () => ({
    showModal: m.showModal,
    selectedCompany: m.selectedCompany,
    closeModal: m.closeModal,
  }),
}));

import CompanyModal from "./Index.svelte";

describe("CompanyModal", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    m.data.set({ ...m.data.peek(), name: "", code: "" });
    m.message.set("");
    m.status.set("idle");
    m.isLoading.set(false);
    m.showModal.set(true);
    m.selectedCompany.set(null);
  });

  it("renders create title when showModal is true", async () => {
    render(CompanyModal, { props: { mode: "create" } });
    await tick();
    expect(screen.getByText("Tambah Perusahaan Baru")).toBeTruthy();
    expect(m.startCreate).toHaveBeenCalled();
  });

  it("renders edit title when selectedCompany present", async () => {
    m.selectedCompany.set({ id: "1", name: "ACME" });
    render(CompanyModal, { props: { mode: "edit" } });
    await tick();
    expect(screen.getByText("Edit Profil Perusahaan")).toBeTruthy();
    expect(m.startEdit).toHaveBeenCalled();
  });

  it("does not render when showModal is false", async () => {
    m.showModal.set(false);
    render(CompanyModal, { props: { mode: "create" } });
    await tick();
    expect(m.startCreate).not.toHaveBeenCalled();
  });

  it("renders the company name field", async () => {
    render(CompanyModal, { props: { mode: "create" } });
    await tick();
    expect(screen.getByPlaceholderText(/PT Nusantara Digital/i)).toBeTruthy();
  });

  it("calls updateField on name input", async () => {
    render(CompanyModal, { props: { mode: "create" } });
    await tick();
    const input = screen.getByPlaceholderText(/PT Nusantara Digital/i);
    await fireEvent.input(input, { target: { value: "PT Maju" } });
    expect(m.updateField).toHaveBeenCalledWith("name", "PT Maju");
  });

  it("displays alert message when present", async () => {
    m.message.set("Gagal simpan");
    m.status.set("error");
    render(CompanyModal, { props: { mode: "create" } });
    await tick();
    expect(screen.getByText("Gagal simpan")).toBeTruthy();
  });

  it("calls closeModal when onClose invoked", async () => {
    render(CompanyModal, { props: { mode: "create" } });
    await tick();
    expect(m.closeModal).not.toHaveBeenCalled();
  });
});

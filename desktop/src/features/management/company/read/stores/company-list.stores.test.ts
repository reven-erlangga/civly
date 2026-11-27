import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { get } from "svelte/store";

const { mockInvoke } = vi.hoisted(() => ({ mockInvoke: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
}));
vi.mock("../../shared/services/local-company-store.util", () => ({
  isTauriRuntime: () => true,
  listCompanies: () => [],
}));

import {
  COMPANY_PAGE_SIZE,
  createCompanyListStore,
  _resetCompanyListStore,
} from "./company-list.stores";

function fullCompany(id: string, name: string) {
  return {
    company: { id, name },
    locations: [],
    contacts: [],
  };
}

describe("company-list.stores", () => {
  beforeEach(() => {
    mockInvoke.mockReset();
    _resetCompanyListStore();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("loads the first page and maps CompanyFull rows", async () => {
    mockInvoke.mockResolvedValue({
      items: [fullCompany("c1", "Acme")],
      total: 1,
    });

    const store = createCompanyListStore();
    await store.load(true);

    expect(mockInvoke).toHaveBeenCalledWith("list_companies_page", {
      limit: COMPANY_PAGE_SIZE,
      offset: 0,
      search: null,
    });
    expect(get(store.items)).toHaveLength(1);
    expect(get(store.items)[0].name).toBe("Acme");
    expect(get(store.total)).toBe(1);
  });

  it("appends the next page with loadMore", async () => {
    mockInvoke
      .mockResolvedValueOnce({
        items: [fullCompany("c1", "Acme")],
        total: 2,
      })
      .mockResolvedValueOnce({
        items: [fullCompany("c2", "Beta")],
        total: 2,
      });

    const store = createCompanyListStore();
    await store.load(true);
    await store.loadMore();

    expect(mockInvoke).toHaveBeenLastCalledWith("list_companies_page", {
      limit: COMPANY_PAGE_SIZE,
      offset: 1,
      search: null,
    });
    expect(get(store.items).map((c) => c.name)).toEqual(["Acme", "Beta"]);
  });

  it("debounces search and reloads from offset 0", async () => {
    vi.useFakeTimers();
    mockInvoke.mockResolvedValue({ items: [], total: 0 });

    const store = createCompanyListStore();
    store.setQuery("acme");

    expect(mockInvoke).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(250);

    expect(mockInvoke).toHaveBeenCalledWith("list_companies_page", {
      limit: COMPANY_PAGE_SIZE,
      offset: 0,
      search: "acme",
    });
  });
});

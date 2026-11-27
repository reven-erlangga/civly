import { beforeAll, afterAll, describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockInvoke = vi.hoisted(() => vi.fn());
const mockFetchCompanies = vi.hoisted(() => vi.fn());
const mockFetchCompanyById = vi.hoisted(() => vi.fn());
const mockDeleteCompanyRemote = vi.hoisted(() => vi.fn());

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => `${url}/graphql`,
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
}));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: any[]) => mockInvoke(...args),
}));

vi.mock("../../shared/services/company-repository.service", () => ({
  fetchCompanies: (...args: any[]) => mockFetchCompanies(...args),
  fetchCompanyById: (...args: any[]) => mockFetchCompanyById(...args),
  deleteCompanyRemote: (...args: any[]) => mockDeleteCompanyRemote(...args),
}));

vi.mock("$lib/stores/ui/ui.svelte", () => ({
  uiState: { serverUrl: "http://test:8000" },
}));

import {
  createCompanyStore,
  _resetTestInstance,
} from "./company.stores";
import { FormStatus } from "@shared/type/response.type";
import type { Company } from "../../shared/types/company.type";

// ── Helpers ──────────────────────────────────────────────────────

function makeCompany(overrides: Partial<Company> = {}): Company {
  return {
    id: "1",
    name: "Test Corp",
    code: "TC",
    fullAddress: "123 St, City",
    email: { id: "1", censored: "test@test.com", type: "Email" },
    phone: { id: "2", censored: "123-456", type: "Phone" },
    fax: null,
    ...overrides,
  };
}

/** Raw full-format record returned by invoke("list_companies") / invoke("get_company"). */
function makeCompanyFull(overrides: any = {}) {
  return {
    company: { id: "1", name: "Test Corp", code: "TC", status: "active" },
    locations: [{ addressLine1: "123 St", city: "City" }],
    contacts: [
      { id: 1, type: "Email", value: "test@test.com", encrypt: false, censored: true },
      { id: 2, type: "Phone", value: "123-456", encrypt: false, censored: true },
    ],
    ...overrides,
  };
}

// ── Suite ────────────────────────────────────────────────────────

// The store routes through the browser storage fallback when Tauri IPC is
// absent; these tests exercise the SQLite path via a mocked `invoke`, so mark
// the runtime as Tauri for the whole file.
beforeAll(() => {
  (window as any).__TAURI_INTERNALS__ = { transformCallback: () => {} };
});
afterAll(() => {
  delete (window as any).__TAURI_INTERNALS__;
});

describe("CompanyStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetTestInstance();
  });

  // ── Singleton ──────────────────────────────────────────────
  describe("singleton", () => {
    it("returns the same instance on multiple calls", () => {
      const store1 = createCompanyStore();
      const store2 = createCompanyStore();
      expect(store1).toBe(store2);
    });

    it("_resetTestInstance allows a fresh instance", () => {
      const store1 = createCompanyStore();
      _resetTestInstance();
      const store2 = createCompanyStore();
      expect(store1).not.toBe(store2);
    });
  });

  // ── Initial state ──────────────────────────────────────────
  describe("initial state", () => {
    it("initializes companies as empty array", () => {
      const store = createCompanyStore();
      expect(get(store.companies)).toEqual([]);
    });

    it("initializes selectedCompany as null", () => {
      const store = createCompanyStore();
      expect(get(store.selectedCompany)).toBeNull();
    });

    it("initializes searchQuery as empty string", () => {
      const store = createCompanyStore();
      expect(get(store.searchQuery)).toBe("");
    });

    it("initializes showModal as false", () => {
      const store = createCompanyStore();
      expect(get(store.showModal)).toBe(false);
    });

    it("initializes showDetailModal as false", () => {
      const store = createCompanyStore();
      expect(get(store.showDetailModal)).toBe(false);
    });

    it("initializes showConfirmDelete as false", () => {
      const store = createCompanyStore();
      expect(get(store.showConfirmDelete)).toBe(false);
    });

    it("initializes isLoading as false", () => {
      const store = createCompanyStore();
      expect(get(store.isLoading)).toBe(false);
    });

    it("initializes status as idle", () => {
      const store = createCompanyStore();
      expect(get(store.status)).toBe(FormStatus.idle);
    });

    it("initializes message as empty string", () => {
      const store = createCompanyStore();
      expect(get(store.message)).toBe("");
    });
  });

  // ── setSearchQuery ─────────────────────────────────────────
  describe("setSearchQuery", () => {
    it("updates the search query", () => {
      const store = createCompanyStore();
      store.setSearchQuery("acme");
      expect(get(store.searchQuery)).toBe("acme");
    });

    it("updates to empty string", () => {
      const store = createCompanyStore();
      store.setSearchQuery("something");
      store.setSearchQuery("");
      expect(get(store.searchQuery)).toBe("");
    });
  });

  // ── openModal / closeModal ─────────────────────────────────
  describe("openModal / closeModal", () => {
    it("openModal sets showModal and selectedCompany", () => {
      const store = createCompanyStore();
      const company = makeCompany();
      store.openModal(company);
      expect(get(store.showModal)).toBe(true);
      expect(get(store.selectedCompany)).toEqual(company);
    });

    it("openModal without argument sets showModal and null selectedCompany", () => {
      const store = createCompanyStore();
      store.openModal();
      expect(get(store.showModal)).toBe(true);
      expect(get(store.selectedCompany)).toBeNull();
    });

    it("closeModal resets showModal and selectedCompany", () => {
      const store = createCompanyStore();
      store.openModal(makeCompany());
      store.closeModal();
      expect(get(store.showModal)).toBe(false);
      expect(get(store.selectedCompany)).toBeNull();
    });
  });

  // ── openConfirmDelete / closeConfirmDelete ─────────────────
  describe("openConfirmDelete / closeConfirmDelete", () => {
    it("openConfirmDelete sets selectedCompany and showConfirmDelete", () => {
      const store = createCompanyStore();
      const company = makeCompany();
      store.openConfirmDelete(company);
      expect(get(store.selectedCompany)).toEqual(company);
      expect(get(store.showConfirmDelete)).toBe(true);
    });

    it("closeConfirmDelete resets showConfirmDelete", () => {
      const store = createCompanyStore();
      store.openConfirmDelete(makeCompany());
      store.closeConfirmDelete();
      expect(get(store.showConfirmDelete)).toBe(false);
      // selectedCompany is not cleared by closeConfirmDelete
      expect(get(store.selectedCompany)).toEqual(makeCompany());
    });
  });

  // ── openDetailModal / closeDetailModal ────────────────────
  describe("openDetailModal / closeDetailModal", () => {
    beforeEach(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        value: false,
      });
    });

    it("openDetailModal with Company object sets selectedCompany and showDetailModal", () => {
      const store = createCompanyStore();
      const company = makeCompany();
      store.openDetailModal(company);
      expect(get(store.selectedCompany)).toEqual(company);
      expect(get(store.showDetailModal)).toBe(true);
    });

    it("openDetailModal with string id fetches local data and sets loading", async () => {
      const store = createCompanyStore();
      const companyFull = makeCompanyFull();
      mockInvoke.mockResolvedValue(companyFull);

      const promise = store.openDetailModal("1");

      // Should be in loading state immediately
      expect(get(store.showDetailModal)).toBe(true);
      expect(get(store.isLoading)).toBe(true);
      expect(get(store.status)).toBe(FormStatus.loading);

      await promise;

      expect(mockInvoke).toHaveBeenCalledWith("get_company", { id: "1" });
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);
      const selected = get(store.selectedCompany);
      expect(selected).not.toBeNull();
      expect(selected!.name).toBe("Test Corp");
    });

    it("openDetailModal handles fetch error gracefully", async () => {
      const store = createCompanyStore();
      mockInvoke.mockRejectedValue(new Error("DB error"));

      await store.openDetailModal("1");

      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("DB error");
    });

    it("openDetailModal uses fallback message when error has no message", async () => {
      const store = createCompanyStore();
      mockInvoke.mockRejectedValue({});

      await store.openDetailModal("1");

      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Gagal memuat detail perusahaan.");
    });

    it("closeDetailModal resets showDetailModal and showConfirmDelete", () => {
      const store = createCompanyStore();
      store.openDetailModal(makeCompany());
      store.closeDetailModal();
      expect(get(store.showDetailModal)).toBe(false);
      expect(get(store.showConfirmDelete)).toBe(false);
    });
  });

  // ── addCompany ─────────────────────────────────────────────
  describe("addCompany", () => {
    it("prepends company to the list", () => {
      const store = createCompanyStore();
      const c1 = makeCompany({ id: "1", name: "First" });
      const c2 = makeCompany({ id: "2", name: "Second" });

      store.addCompany(c1);
      expect(get(store.companies)).toHaveLength(1);

      store.addCompany(c2);
      expect(get(store.companies)).toHaveLength(2);
      expect(get(store.companies)[0].name).toBe("Second"); // newest first
    });
  });

  // ── updateCompanyInState ───────────────────────────────────
  describe("updateCompanyInState", () => {
    it("updates matching company by id", () => {
      const store = createCompanyStore();
      const original = makeCompany({ id: "1", name: "Old Name" });
      store.addCompany(original);

      const updated = makeCompany({ id: "1", name: "New Name" });
      store.updateCompanyInState(updated);

      const companies = get(store.companies);
      expect(companies).toHaveLength(1);
      expect(companies[0].name).toBe("New Name");
    });

    it("does nothing when id does not match", () => {
      const store = createCompanyStore();
      store.addCompany(makeCompany({ id: "1" }));

      store.updateCompanyInState(makeCompany({ id: "2", name: "Other" }));

      expect(get(store.companies)).toHaveLength(1);
      expect(get(store.companies)[0].name).toBe("Test Corp");
    });
  });

  // ── deleteCompany ──────────────────────────────────────────
  describe("deleteCompany", () => {
    it("removes company and closes confirm dialog on success", async () => {
      const store = createCompanyStore();
      const company = makeCompany();
      store.addCompany(company);
      store.openConfirmDelete(company);

      mockDeleteCompanyRemote.mockResolvedValue(true);

      const result = await store.deleteCompany("1");

      expect(result).toBe(true);
      expect(mockDeleteCompanyRemote).toHaveBeenCalledWith("http://test:8000", "1");
      expect(get(store.companies)).toHaveLength(0);
      expect(get(store.showConfirmDelete)).toBe(false);
      expect(get(store.selectedCompany)).toBeNull();
    });

    it("does not remove company when server returns false", async () => {
      const store = createCompanyStore();
      store.addCompany(makeCompany());

      mockDeleteCompanyRemote.mockResolvedValue(false);

      const result = await store.deleteCompany("1");

      expect(result).toBe(false);
      expect(get(store.companies)).toHaveLength(1);
    });

    it("sets error state on failure", async () => {
      const store = createCompanyStore();
      store.addCompany(makeCompany());

      mockDeleteCompanyRemote.mockRejectedValue(new Error("Delete failed"));

      const result = await store.deleteCompany("1");

      expect(result).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Delete failed");
    });

    it("uses fallback message on error without message", async () => {
      const store = createCompanyStore();
      mockDeleteCompanyRemote.mockRejectedValue({});

      await store.deleteCompany("1");

      expect(get(store.message)).toBe("Gagal menghapus perusahaan.");
    });

    it("uses serverUrl from uiState mock", async () => {
      const store = createCompanyStore();
      mockDeleteCompanyRemote.mockResolvedValue(true);
      await store.deleteCompany("1");
      expect(mockDeleteCompanyRemote).toHaveBeenCalledWith("http://test:8000", "1");
    });
  });

  // ── loadCompanies ──────────────────────────────────────────
  describe("loadCompanies", () => {
    beforeEach(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        value: false,
      });
    });

    it("loads companies from local SQLite via invoke", async () => {
      const store = createCompanyStore();
      const companyFull = makeCompanyFull();
      mockInvoke.mockResolvedValue([companyFull]);

      await store.loadCompanies();

      expect(mockInvoke).toHaveBeenCalledWith("list_companies");
      expect(get(store.companies)).toHaveLength(1);
      expect(get(store.companies)[0].name).toBe("Test Corp");
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);
    });

    it("sets loading state before fetch", async () => {
      const store = createCompanyStore();
      mockInvoke.mockImplementation(() => new Promise(() => {})); // Never resolves
      store.loadCompanies();
      expect(get(store.isLoading)).toBe(true);
      expect(get(store.status)).toBe(FormStatus.loading);
    });

    it("handles empty result from invoke", async () => {
      const store = createCompanyStore();
      mockInvoke.mockResolvedValue(null);

      await store.loadCompanies();

      expect(get(store.companies)).toEqual([]);
      expect(get(store.status)).toBe(FormStatus.success);
    });

    it("sets error state on failure", async () => {
      const store = createCompanyStore();
      mockInvoke.mockRejectedValue(new Error("DB connection failed"));

      await store.loadCompanies();

      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("DB connection failed");
    });

    it("uses fallback message when error has no message", async () => {
      const store = createCompanyStore();
      mockInvoke.mockRejectedValue({});

      await store.loadCompanies();

      expect(get(store.message)).toBe("Gagal memuat daftar perusahaan.");
    });
  });

  // ── loadCompanies sync path ────────────────────────────────
  describe("loadCompanies sync path (when online)", () => {
    beforeEach(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        value: true,
      });
    });

    it("syncs from backend when online, saves to SQLite, and reloads", async () => {
      const store = createCompanyStore();

      // First call to list_companies returns local data
      const localFull = makeCompanyFull({ company: { id: "1", name: "Local Corp", code: "LC", status: "active" } });
      // Second call after sync returns updated data
      const updatedFull = makeCompanyFull({ company: { id: "1", name: "Remote Corp", code: "RC", status: "active" } });

      mockInvoke
        .mockResolvedValueOnce([localFull])   // first list_companies
        .mockResolvedValueOnce(undefined)      // save_companies_sync (batched)
        .mockResolvedValueOnce([updatedFull]); // second list_companies

      const remoteData = [makeCompany({ id: "1", name: "Remote Corp", code: "RC" })];
      mockFetchCompanies.mockResolvedValue(remoteData);

      await store.loadCompanies();

      // SUCCESS from first invoke
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);

      // After sync + reload, should have updated data
      // Note: the final state update after reload will have the success meta
      expect(get(store.companies)).toHaveLength(1);
      expect(get(store.companies)[0].name).toBe("Remote Corp");

      expect(mockFetchCompanies).toHaveBeenCalledWith("http://test:8000");
      expect(mockInvoke).toHaveBeenCalledWith("save_companies_sync", {
        companies: expect.any(Array),
      });
    });

    it("syncs from backend when navigator.onLine is true", async () => {
      const store = createCompanyStore();
      mockInvoke.mockResolvedValue([]);
      mockFetchCompanies.mockResolvedValue([]);

      await store.loadCompanies();

      expect(mockFetchCompanies).toHaveBeenCalled();
    });
  });

  // ── filteredCompanies ──────────────────────────────────────
  describe("filteredCompanies derived store", () => {
    function buildCompanies(): Company[] {
      return [
        makeCompany({ id: "1", name: "Alpha Corp", code: "AC", fullAddress: "123 Main St", email: { id: "10", censored: "alpha@corp.com", type: "Email" }, phone: { id: "20", censored: "111-111", type: "Phone" } }),
        makeCompany({ id: "2", name: "Beta Inc", code: "BI", fullAddress: "456 Oak Ave", email: { id: "11", censored: "beta@inc.com", type: "Email" }, phone: { id: "21", censored: "222-222", type: "Phone" } }),
        makeCompany({ id: "3", name: "Gamma LLC", code: "GL", fullAddress: "789 Pine Rd", email: { id: "12", censored: "gamma@llc.com", type: "Email" }, phone: { id: "22", censored: "333-333", type: "Phone" } }),
      ];
    }

    function loadCompanies(store: ReturnType<typeof createCompanyStore>, companies: Company[]) {
      // Use the internal state — we simulate by calling addCompany for each
      companies.forEach((c) => store.addCompany(c));
    }

    it("returns all companies when search query is empty", () => {
      const store = createCompanyStore();
      loadCompanies(store, buildCompanies());
      store.setSearchQuery("");
      expect(get(store.filteredCompanies)).toHaveLength(3);
    });

    it("filters by name", () => {
      const store = createCompanyStore();
      loadCompanies(store, buildCompanies());
      store.setSearchQuery("Alpha");
      const filtered = get(store.filteredCompanies);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("1");
    });

    it("filters by code", () => {
      const store = createCompanyStore();
      loadCompanies(store, buildCompanies());
      store.setSearchQuery("BI");
      const filtered = get(store.filteredCompanies);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("2");
    });

    it("filters by fullAddress", () => {
      const store = createCompanyStore();
      loadCompanies(store, buildCompanies());
      store.setSearchQuery("Oak");
      const filtered = get(store.filteredCompanies);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("2");
    });

    it("filters by email censored", () => {
      const store = createCompanyStore();
      loadCompanies(store, buildCompanies());
      store.setSearchQuery("beta@inc");
      const filtered = get(store.filteredCompanies);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("2");
    });

    it("filters by phone censored", () => {
      const store = createCompanyStore();
      loadCompanies(store, buildCompanies());
      store.setSearchQuery("333-333");
      const filtered = get(store.filteredCompanies);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("3");
    });

    it("returns empty when no match", () => {
      const store = createCompanyStore();
      loadCompanies(store, buildCompanies());
      store.setSearchQuery("nonexistent");
      expect(get(store.filteredCompanies)).toHaveLength(0);
    });

    it("is case insensitive", () => {
      const store = createCompanyStore();
      loadCompanies(store, buildCompanies());
      store.setSearchQuery("alpha corp");
      expect(get(store.filteredCompanies)).toHaveLength(1);
    });

    it("trims whitespace from query", () => {
      const store = createCompanyStore();
      loadCompanies(store, buildCompanies());
      store.setSearchQuery("  Beta  ");
      expect(get(store.filteredCompanies)).toHaveLength(1);
    });
  });

  // ── Mapping functions ──────────────────────────────────────
  describe("mapping functions", () => {
    it("mapCompanyFullToCompany maps full format to Company", () => {
      const store = createCompanyStore();
      const full = makeCompanyFull();
      const result = store.mapCompanyFullToCompany(full);

      expect(result.id).toBe("1");
      expect(result.name).toBe("Test Corp");
      expect(result.code).toBe("TC");
      expect(result.fullAddress).toBe("123 St, City");
      expect(result.email).toEqual({ id: "1", censored: "test@test.com", type: "Email" });
      expect(result.phone).toEqual({ id: "2", censored: "123-456", type: "Phone" });
      expect(result.fax).toBeNull();
    });

    it("mapCompanyFullToCompany handles missing optional fields", () => {
      const store = createCompanyStore();
      const full = {
        company: { id: "2", name: "Minimal" },
        contacts: [],
        locations: [],
      };
      const result = store.mapCompanyFullToCompany(full);

      expect(result.id).toBe("2");
      expect(result.name).toBe("Minimal");
      expect(result.code).toBeUndefined();
      expect(result.fullAddress).toBeUndefined();
      expect(result.email).toBeNull();
      expect(result.phone).toBeNull();
      expect(result.fax).toBeNull();
    });

    it("mapCompanyFullToCompany handles address_line1 field", () => {
      const store = createCompanyStore();
      const full = {
        company: { id: "3", name: "Snake Case" },
        locations: [{ address_line1: "456 Elm St", city: "Metro" }],
        contacts: [],
      };
      const result = store.mapCompanyFullToCompany(full);
      expect(result.fullAddress).toBe("456 Elm St, Metro");
    });

    it("mapCompanyFullToCompany handles contact_type field", () => {
      const store = createCompanyStore();
      const full = {
        company: { id: "4", name: "Contact Type Test" },
        locations: [],
        contacts: [
          { id: 5, contact_type: "email", value: "contact@test.com" },
          { id: 6, contact_type: "phone", value: "555-000" },
          { id: 7, contact_type: "fax", value: "555-111" },
        ],
      };
      const result = store.mapCompanyFullToCompany(full);
      expect(result.email).toEqual({ id: "5", censored: "contact@test.com", type: "Email" });
      expect(result.phone).toEqual({ id: "6", censored: "555-000", type: "Phone" });
      expect(result.fax).toEqual({ id: "7", censored: "555-111", type: "Fax" });
    });

    it("mapCompanyFullToCompany handles fax contact", () => {
      const store = createCompanyStore();
      const full = {
        company: { id: "5", name: "Fax Test" },
        locations: [],
        contacts: [{ id: 8, type: "Fax", value: "555-FAX" }],
      };
      const result = store.mapCompanyFullToCompany(full);
      expect(result.fax).toEqual({ id: "8", censored: "555-FAX", type: "Fax" });
    });

    it("mapCompanyToCompanyFull maps Company to full format", () => {
      const store = createCompanyStore();
      const company = makeCompany();
      const result = store.mapCompanyToCompanyFull(company);

      expect(result.company).toEqual({ id: "1", name: "Test Corp", code: "TC", status: "active" });
      expect(result.locations).toEqual([{ addressLine1: "123 St, City" }]);
      expect(result.contacts).toContainEqual({ type: "Email", value: "test@test.com", encrypt: false, censored: true });
      expect(result.contacts).toContainEqual({ type: "Phone", value: "123-456", encrypt: false, censored: true });
    });

    it("mapCompanyToCompanyFull includes fax when present", () => {
      const store = createCompanyStore();
      const company = makeCompany({
        fax: { id: "3", censored: "555-FAX", type: "Fax" },
      });
      const result = store.mapCompanyToCompanyFull(company);

      expect(result.contacts).toContainEqual({ type: "Fax", value: "555-FAX", encrypt: false, censored: true });
    });

    it("mapCompanyToCompanyFull omits contacts when null", () => {
      const store = createCompanyStore();
      const company: Company = {
        id: "1",
        name: "No Contact",
        email: null,
        phone: null,
        fax: null,
      };
      const result = store.mapCompanyToCompanyFull(company);

      expect(result.contacts).toEqual([]);
      expect(result.locations).toEqual([]);
    });

    it("mapCompanyToCompanyFull omits locations when fullAddress is absent", () => {
      const store = createCompanyStore();
      const company: Company = {
        id: "1",
        name: "No Address",
        email: null,
        phone: null,
        fax: null,
      };
      const result = store.mapCompanyToCompanyFull(company);

      expect(result.locations).toEqual([]);
      expect(result.contacts).toEqual([]);
    });

    it("mapCompanyToCompanyFull includes code even when undefined", () => {
      const store = createCompanyStore();
      const company: Company = {
        id: "1",
        name: "No Code",
        code: undefined,
        email: null,
        phone: null,
        fax: null,
      };
      const result = store.mapCompanyToCompanyFull(company);

      expect(result.company.code).toBeUndefined();
    });
  });

  // ── Singleton shared state ─────────────────────────────────
  describe("singleton shared state", () => {
    it("shares state across multiple calls", () => {
      const storeA = createCompanyStore();
      const storeB = createCompanyStore();

      storeA.addCompany(makeCompany({ id: "s1", name: "Shared" }));

      expect(get(storeB.companies)).toHaveLength(1);
      expect(get(storeB.companies)[0].id).toBe("s1");
    });
  });

  // ── loadCompanies offline path ─────────────────────────────
  describe("loadCompanies offline behavior", () => {
    it("does not call fetchCompanies when offline", async () => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        value: false,
      });

      const store = createCompanyStore();
      const companyFull = makeCompanyFull();
      mockInvoke.mockResolvedValue([companyFull]);

      await store.loadCompanies();

      // After local load, should NOT have called remote fetch
      expect(mockFetchCompanies).not.toHaveBeenCalled();
      expect(get(store.companies)).toHaveLength(1);
    });
  });
});

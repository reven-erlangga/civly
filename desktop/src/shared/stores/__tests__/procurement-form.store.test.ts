import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";
import { ProcurementPriority, ProcurementStatus } from "../../../features/management/procurement/shared/types/procurement.type";

// ── Hoisted mock refs ──

const {
  mockCreateProcurement,
  mockUpdateProcurement,
  mockAddToList,
  mockUpdateInList,
  mockSetSelected,
} = vi.hoisted(() => ({
  mockCreateProcurement: vi.fn(),
  mockUpdateProcurement: vi.fn(),
  mockAddToList: vi.fn(),
  mockUpdateInList: vi.fn(),
  mockSetSelected: vi.fn(),
}));

// ── State helpers for reactive mocks ──

let mockServerUrl = "http://test:8000";

// ── Module mocks ──

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => `${url}/graphql`,
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
  syncMutation: () => Promise.resolve({ success: true, data: null }),
  registerSyncMutation: () => {},
  enqueueAndSync: () => Promise.resolve(),
}));

vi.mock("@shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: () => ({ query: vi.fn(), mutate: vi.fn() }),
}));

vi.mock("$lib/stores/ui/ui.svelte", () => ({
  uiState: {
    get serverUrl() { return mockServerUrl; },
    set serverUrl(v: string) { mockServerUrl = v; },
  },
}));

vi.mock("../../../features/management/procurement/shared/services/procurement-repository.service", () => ({
  createProcurement: (...args: any[]) => mockCreateProcurement(...args),
  updateProcurement: (...args: any[]) => mockUpdateProcurement(...args),
}));

vi.mock("../../../features/management/procurement/read/stores/procurement-fetch.stores", () => ({
  createProcurementFetchStore: () => ({
    addToList: (...args: any[]) => mockAddToList(...args),
    updateInList: (...args: any[]) => mockUpdateInList(...args),
    setSelected: (...args: any[]) => mockSetSelected(...args),
  }),
}));

// ── Module under test ──

import { createProcurementFormStore } from "../procurement-form.stores";

describe("ProcurementFormStore", () => {
  let store: ReturnType<typeof createProcurementFormStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockServerUrl = "http://test:8000";
    store = createProcurementFormStore();
  });

  // ── Initialization ──

  describe("initialization", () => {
    it("initializes with empty data fields", () => {
      const d = get(store.data);
      expect(d.name).toBe("");
      expect(d.description).toBe("");
      expect(d.budget).toBe(0);
      expect(d.deadline).toBe("");
      expect(d.priority).toBe("Medium");
      expect(d.officerName).toBe("");
      expect(d.officerTitle).toBe("");
      expect(d.officerPhone).toBe("");
      expect(d.officerEmail).toBe("");
    });

    it("initializes with step 0", () => {
      expect(get(store.step)).toBe(0);
    });

    it("initializes with empty errors", () => {
      expect(get(store.errors)).toEqual({});
    });

    it("initializes with status idle", () => {
      expect(get(store.status)).toBe("idle");
    });

    it("initializes with empty message", () => {
      expect(get(store.message)).toBe("");
    });

    it("initializes with loading false", () => {
      expect(get(store.isLoading)).toBe(false);
    });
  });

  // ── startCreate ──

  describe("startCreate", () => {
    it("resets state to initial values", () => {
      // Mutate state first
      store.updateField("name", "Test");
      store.updateField("budget", 500000);
      store.startCreate();

      expect(get(store.data).name).toBe("");
      expect(get(store.data).budget).toBe(0);
      expect(get(store.step)).toBe(0);
    });
  });

  // ── startEdit ──

  describe("startEdit", () => {
    it("populates form from procurement object", () => {
      const procurement = {
        id: "p1",
        code: "C1",
        name: "Edit Project",
        description: "Edit desc",
        budget: 750000,
        deadline: "2026-12-31",
        status: ProcurementStatus.Active,
        priority: ProcurementPriority.High,
        officer: {
          id: "o1",
          name: "Officer Name",
          title: "Manager",
          email: { id: "c1", censored: "o@ex.com", type: "email" },
          phone: { id: "c2", censored: "081234", type: "phone" },
        },
      };

      store.startEdit(procurement);

      const d = get(store.data);
      expect(d.id).toBe("p1");
      expect(d.name).toBe("Edit Project");
      expect(d.description).toBe("Edit desc");
      expect(d.budget).toBe(750000);
      expect(d.deadline).toBe("2026-12-31");
      expect(d.priority).toBe("High");
      expect(d.officerName).toBe("Officer Name");
      expect(d.officerTitle).toBe("Manager");
      expect(d.officerPhone).toBe("081234");
      expect(d.officerEmail).toBe("o@ex.com");
    });
  });

  // ── updateField ──

  describe("updateField", () => {
    it("updates a string field and clears its error", () => {
      store.updateField("name", "New Name");
      expect(get(store.data).name).toBe("New Name");
    });

    it("updates a number field", () => {
      store.updateField("budget", 1000000);
      expect(get(store.data).budget).toBe(1000000);
    });

    it("clears error for the updated field", () => {
      store.updateField("name", ""); // trigger potential error later
      // Simulate an error
      store.nextStep(); // This should fail validation and set error
      expect(get(store.errors)["name"]).toBeDefined();

      store.updateField("name", "Fixed Name");
      expect(get(store.errors)["name"]).toBe("");
    });
  });

  // ── nextStep ──

  describe("nextStep", () => {
    it("advances step 0 when name is valid", () => {
      store.updateField("name", "Project");
      store.updateField("budget", 100000);

      const result = store.nextStep();
      expect(result).toBe(true);
      expect(get(store.step)).toBe(1);
    });

    it("rejects step 0 when name is empty", () => {
      store.updateField("name", "");
      store.updateField("budget", 100000);

      const result = store.nextStep();
      expect(result).toBe(false);
      expect(get(store.errors)["name"]).toBe("Nama pengadaan wajib diisi.");
      expect(get(store.step)).toBe(0);
    });

    it("rejects step 1 when budget is 0", () => {
      store.updateField("name", "Project");
      store.nextStep(); // step 1
      store.updateField("budget", 0);

      const result = store.nextStep();
      expect(result).toBe(false);
      expect(get(store.errors)["budget"]).toBe("Budget wajib diisi.");
      expect(get(store.step)).toBe(1);
    });

    it("rejects step 1 when budget is negative", () => {
      store.updateField("name", "Project");
      store.nextStep(); // step 1
      store.updateField("budget", -1);

      const result = store.nextStep();
      expect(result).toBe(false);
      expect(get(store.errors)["budget"]).toBe("Budget wajib diisi.");
      expect(get(store.step)).toBe(1);
    });

    it("validates officer fields at step 2", () => {
      // Advance to step 2 first
      store.updateField("name", "Project");
      store.updateField("budget", 100000);
      store.nextStep(); // step 1
      store.nextStep(); // step 2
      expect(get(store.step)).toBe(2);

      // Now validate step 2 with empty officer fields
      const result = store.nextStep();
      expect(result).toBe(false);
      expect(get(store.errors)["officerName"]).toBe("Nama pejabat wajib diisi.");
      expect(get(store.errors)["officerTitle"]).toBe("Jabatan wajib diisi.");
    });

    it("advances step 2 when officer fields are valid", () => {
      store.updateField("name", "Project");
      store.updateField("budget", 100000);
      store.nextStep(); // step 1
      store.nextStep(); // step 2

      store.updateField("officerName", "John");
      store.updateField("officerTitle", "Manager");

      const result = store.nextStep();
      expect(result).toBe(true);
      expect(get(store.step)).toBe(3);
    });
  });

  // ── prevStep ──

  describe("prevStep", () => {
    it("decrements step", () => {
      // Advance to step 1
      store.updateField("name", "Project");
      store.updateField("budget", 100000);
      store.nextStep();
      expect(get(store.step)).toBe(1);

      store.prevStep();
      expect(get(store.step)).toBe(0);
    });

    it("does not go below 0", () => {
      store.prevStep();
      expect(get(store.step)).toBe(0);

      store.prevStep();
      expect(get(store.step)).toBe(0);
    });

    it("clears errors on prevStep", () => {
      store.updateField("name", "");
      store.nextStep(); // sets error
      expect(Object.keys(get(store.errors)).length).toBeGreaterThan(0);

      store.prevStep();
      expect(get(store.errors)).toEqual({});
    });
  });

  // ── submitForm ──

  describe("submitForm", () => {
    it("validates and returns null when name is empty", async () => {
      const result = await store.submitForm();
      expect(result).toBeNull();
      expect(get(store.errors)["name"]).toBe("Nama pengadaan wajib diisi.");
      expect(get(store.step)).toBe(0);
    });

    it("validates and returns null when budget is 0", async () => {
      store.updateField("name", "Project");
      store.updateField("budget", 0);

      const result = await store.submitForm();
      expect(result).toBeNull();
      expect(get(store.errors)["budget"]).toBe("Budget wajib diisi.");
      expect(get(store.step)).toBe(1);
    });

    it("validates officer fields", async () => {
      store.updateField("name", "Project");
      store.updateField("budget", 100000);

      const result = await store.submitForm();
      expect(result).toBeNull();
      expect(get(store.errors)["officerName"]).toBe("Nama pejabat wajib diisi.");
      expect(get(store.errors)["officerTitle"]).toBe("Jabatan wajib diisi.");
      expect(get(store.step)).toBe(2);
    });

    it("creates a new procurement on successful submission", async () => {
      const created = { id: "p1", code: "PRC-001", name: "Project", budget: 100000, status: "Active" as const, priority: "Medium" as const };
      mockCreateProcurement.mockResolvedValue(created);

      store.updateField("name", "Project");
      store.updateField("budget", 100000);
      store.updateField("officerName", "John");
      store.updateField("officerTitle", "Manager");

      const result = await store.submitForm();

      expect(result).toEqual(created);
      expect(mockCreateProcurement).toHaveBeenCalledOnce();
      expect(mockAddToList).toHaveBeenCalledWith(created);
      expect(mockSetSelected).toHaveBeenCalledWith(created);
      expect(get(store.status)).toBe("success");
      expect(get(store.message)).toBe("Pengadaan berhasil dibuat!");
    });

    it("passes the selected company (clientId) to the create call", async () => {
      const created = { id: "p2", code: "PRC-002", name: "With Company", budget: 100000, status: "Draft" as const, priority: "Medium" as const };
      mockCreateProcurement.mockResolvedValue(created);

      store.updateField("name", "With Company");
      store.updateField("budget", 100000);
      store.updateField("officerName", "John");
      store.updateField("officerTitle", "Manager");
      store.updateField("clientId", "company-1");

      await store.submitForm();

      expect(mockCreateProcurement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ clientId: "company-1" }),
      );
    });

    it("updates an existing procurement on successful submission", async () => {
      const updated = { id: "p1", code: "PRC-001", name: "Updated", budget: 100000, status: "Active" as const, priority: "Medium" as const };
      mockUpdateProcurement.mockResolvedValue(updated);

      // Start edit to set id
      store.startEdit({
        id: "p1",
        code: "C1",
        name: "Original",
        budget: 50000,
        status: ProcurementStatus.Active,
        priority: ProcurementPriority.Medium,
      });

      // Override with valid data
      store.updateField("name", "Updated");
      store.updateField("budget", 100000);
      store.updateField("officerName", "John");
      store.updateField("officerTitle", "Manager");

      const result = await store.submitForm();

      expect(result).toEqual(updated);
      expect(mockUpdateProcurement).toHaveBeenCalledOnce();
      expect(mockUpdateInList).toHaveBeenCalledWith(updated);
      expect(mockSetSelected).toHaveBeenCalledWith(updated);
      expect(get(store.message)).toBe("Pengadaan berhasil diperbarui!");
    });

    it("handles error during creation", async () => {
      mockCreateProcurement.mockRejectedValue(new Error("Gagal menyimpan proyek."));

      store.updateField("name", "Project");
      store.updateField("budget", 100000);
      store.updateField("officerName", "John");
      store.updateField("officerTitle", "Manager");

      const result = await store.submitForm();

      expect(result).toBeNull();
      expect(get(store.status)).toBe("error");
      expect(get(store.message)).toBe("Gagal menyimpan proyek.");
    });

    it("sets loading state during submission", async () => {
      mockCreateProcurement.mockImplementation(() => new Promise((r) => setTimeout(r, 50)));

      store.updateField("name", "Project");
      store.updateField("budget", 100000);
      store.updateField("officerName", "John");
      store.updateField("officerTitle", "Manager");

      const promise = store.submitForm();
      expect(get(store.isLoading)).toBe(true);
      expect(get(store.status)).toBe("loading");

      await promise;
    });
  });

  // ── dismissAlert ──

  describe("dismissAlert", () => {
    it("resets status to idle and clears message", () => {
      // Set some state
      store.updateField("name", "Project");
      store.updateField("budget", 100000);
      store.updateField("officerName", "John");
      store.updateField("officerTitle", "Manager");
      mockCreateProcurement.mockRejectedValue(new Error("Error"));
      store.submitForm().then(() => {});
      // Just directly set and dismiss
      store.dismissAlert();

      expect(get(store.status)).toBe("idle");
      expect(get(store.message)).toBe("");
    });
  });
});

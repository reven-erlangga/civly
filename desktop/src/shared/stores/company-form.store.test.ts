import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

// Mock the repository service
vi.mock("../../features/management/company/shared/services/company-repository.service", () => ({
  createCompany: vi.fn(),
  updateCompany: vi.fn(),
}));

// Mock uiState
vi.mock("$lib/stores/ui/ui.svelte", () => ({
  uiState: { serverUrl: "http://127.0.0.1:8080/graphql" },
}));

import { createCompanyFormStore } from "./company-form.stores";
import {
  createCompany,
  updateCompany,
} from "../../features/management/company/shared/services/company-repository.service";
import { FormStatus } from "@shared/type/response.type";

describe("createCompanyFormStore", () => {
  let mainStore: any;
  let formStore: ReturnType<typeof createCompanyFormStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    mainStore = {
      addCompany: vi.fn(),
      updateCompanyInState: vi.fn(),
    };
    formStore = createCompanyFormStore(mainStore);
  });

  describe("initial state", () => {
    it("starts with empty form data", () => {
      const data = get(formStore.data);
      expect(data.code).toBe("");
      expect(data.name).toBe("");
      expect(data.fullAddress).toBe("");
      expect(data.email).toBe("");
      expect(data.phone).toBe("");
      expect(data.fax).toBe("");
      expect(data.website).toBe("");
    });

    it("starts with no errors", () => {
      expect(get(formStore.errors)).toEqual({});
    });

    it("starts with no touched fields", () => {
      expect(get(formStore.touched)).toEqual({});
    });

    it("starts with idle status", () => {
      expect(get(formStore.status)).toBe(FormStatus.idle);
    });

    it("starts with empty message", () => {
      expect(get(formStore.message)).toBe("");
    });

    it("isLoading is false initially", () => {
      expect(get(formStore.isLoading)).toBe(false);
    });
  });

  describe("startCreate", () => {
    it("resets form state to initial values", () => {
      // First set some values
      formStore.updateField("name", "Test Corp");
      formStore.updateField("code", "C001");

      // Then reset
      formStore.startCreate();
      const data = get(formStore.data);
      expect(data.name).toBe("");
      expect(data.code).toBe("");
      expect(get(formStore.errors)).toEqual({});
      expect(get(formStore.touched)).toEqual({});
      expect(get(formStore.status)).toBe(FormStatus.idle);
    });
  });

  describe("startEdit", () => {
    it("populates form data from a company object", () => {
      const company: any = {
        id: "123",
        code: "C001",
        name: "Edit Corp",
        fullAddress: "123 Main St",
        email: { censored: "edit@corp.com" },
        phone: { censored: "+62-812" },
        fax: { censored: "+62-21" },
        website: "https://editcorp.com",
      };

      formStore.startEdit(company);
      const data = get(formStore.data);
      expect(data.id).toBe("123");
      expect(data.code).toBe("C001");
      expect(data.name).toBe("Edit Corp");
      expect(data.fullAddress).toBe("123 Main St");
      expect(data.email).toBe("edit@corp.com");
      expect(data.phone).toBe("+62-812");
      expect(data.fax).toBe("+62-21");
      expect(data.website).toBe("https://editcorp.com");
    });

    it("resets errors, touched, and status", () => {
      const company: any = { id: "1", name: "Test" };
      formStore.startEdit(company);
      expect(get(formStore.errors)).toEqual({});
      expect(get(formStore.touched)).toEqual({});
      expect(get(formStore.status)).toBe(FormStatus.idle);
    });

    it("handles missing optional fields", () => {
      const company: any = { id: "1", name: "Minimal Corp" };
      formStore.startEdit(company);
      const data = get(formStore.data);
      expect(data.code).toBe("");
      expect(data.fullAddress).toBe("");
      expect(data.email).toBe("");
      expect(data.phone).toBe("");
      expect(data.fax).toBe("");
      expect(data.website).toBe("");
    });
  });

  describe("updateField", () => {
    it("updates the specified field value", () => {
      formStore.updateField("name", "New Corp Name");
      expect(get(formStore.data).name).toBe("New Corp Name");
    });

    it("marks the field as touched", () => {
      formStore.updateField("email", "test@test.com");
      expect(get(formStore.touched).email).toBe(true);
    });

    it("clears the error for the field being updated", () => {
      formStore.updateField("name", ""); // trigger nothing
      // Manually set an error to simulate validation
      formStore["updateField"]("name", "New Name");
      expect(get(formStore.errors).name).toBe("");
    });
  });

  describe("submitForm", () => {
    describe("validation error path", () => {
      it("returns false when name is empty", async () => {
        const result = await formStore.submitForm();
        expect(result).toBe(false);
      });

      it("sets field errors on validation failure", async () => {
        await formStore.submitForm();
        const errors = get(formStore.errors);
        expect(Object.keys(errors).length).toBeGreaterThan(0);
        expect(get(formStore.status)).toBe(FormStatus.error);
        expect(get(formStore.message)).toBe(
          "Mohon periksa kembali inputan formulir Anda.",
        );
      });

      it("returns false when name is too short", async () => {
        formStore.updateField("name", "A");
        const result = await formStore.submitForm();
        expect(result).toBe(false);
      });
    });

    describe("create path", () => {
      it("creates company and calls mainStore.addCompany on success", async () => {
        const createdCompany = { id: "1", name: "New Corp" };
        vi.mocked(createCompany).mockResolvedValue(createdCompany as any);

        formStore.updateField("name", "New Corp");
        const result = await formStore.submitForm();

        expect(result).toBe(true);
        expect(createCompany).toHaveBeenCalled();
        expect(mainStore.addCompany).toHaveBeenCalledWith(createdCompany);
        expect(get(formStore.status)).toBe(FormStatus.success);
      });

      it("handles API error during create", async () => {
        vi.mocked(createCompany).mockRejectedValue(
          new Error("Server unavailable"),
        );

        formStore.updateField("name", "New Corp");
        const result = await formStore.submitForm();

        expect(result).toBe(false);
        expect(get(formStore.status)).toBe(FormStatus.error);
        expect(get(formStore.message)).toBe("Server unavailable");
      });
    });

    describe("edit path", () => {
      it("updates company and calls mainStore.updateCompanyInState on success", async () => {
        const company: any = {
          id: "123",
          name: "Existing Corp",
          code: "EC001",
        };
        formStore.startEdit(company);

        const updatedCompany = { id: "123", name: "Updated Corp" };
        vi.mocked(updateCompany).mockResolvedValue(updatedCompany as any);

        const result = await formStore.submitForm();

        expect(result).toBe(true);
        expect(updateCompany).toHaveBeenCalled();
        expect(mainStore.updateCompanyInState).toHaveBeenCalledWith(
          updatedCompany,
        );
        expect(get(formStore.status)).toBe(FormStatus.success);
      });

      it("handles API error during update", async () => {
        const company: any = { id: "123", name: "Existing Corp" };
        formStore.startEdit(company);

        vi.mocked(updateCompany).mockRejectedValue(
          new Error("Update failed"),
        );

        const result = await formStore.submitForm();

        expect(result).toBe(false);
        expect(get(formStore.status)).toBe(FormStatus.error);
        expect(get(formStore.message)).toBe("Update failed");
      });
    });
  });

  describe("dismissAlert", () => {
    it("resets status to idle and clears message", () => {
      // Set an error state first
      formStore.updateField("name", "");
      formStore.submitForm();

      formStore.dismissAlert();
      expect(get(formStore.status)).toBe(FormStatus.idle);
      expect(get(formStore.message)).toBe("");
    });

    it("resets from success state", () => {
      formStore.updateField("name", "Test Corp");
      vi.mocked(createCompany).mockResolvedValue({ id: "1", name: "Test Corp" } as any);
      formStore.submitForm();

      formStore.dismissAlert();
      expect(get(formStore.status)).toBe(FormStatus.idle);
      expect(get(formStore.message)).toBe("");
    });
  });
});

import { writable, get, derived } from "svelte/store";
import type {
  Company,
  CompanyFormState,
  CreateCompanyInput,
  UpdateCompanyInput,
} from "../../features/management/company/shared/types/company.type";
import {
  createCompany,
  updateCompany,
} from "../../features/management/company/shared/services/company-repository.service";
import { companyFormSchema } from "../../features/management/company/shared/schemas/company.schema";
import { uiState } from "$lib/stores/ui/ui.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { FormStatus } from "@shared/type/response.type";

const initialState: CompanyFormState = {
  data: {
    code: "",
    name: "",
    fullAddress: "",
    email: "",
    phone: "",
    fax: "",
    website: "",
    industry: "",
    city: "",
    province: "",
    country: "",
    postalCode: "",
    legalEntity: "",
    foundedYear: "",
    employeesCount: "",
    status: "active",
    description: "",
    logo: "",
    taxId: "",
  },
  errors: {},
  touched: {},
  status: FormStatus.idle,
  message: "",
};

export function createCompanyFormStore(mainStore: any) {
  const state = writable<CompanyFormState>({ ...initialState });

  const data = derived(state, ($s) => $s.data);
  const errors = derived(state, ($s) => $s.errors);
  const touched = derived(state, ($s) => $s.touched);
  const status = derived(state, ($s) => $s.status);
  const message = derived(state, ($s) => $s.message);
  const isLoading = derived(state, ($s) => $s.status === FormStatus.loading);

  function startCreate() {
    state.set({
      data: {
        code: "",
        name: "",
        fullAddress: "",
        email: "",
        phone: "",
        fax: "",
        website: "",
        industry: "",
        city: "",
        province: "",
        country: "",
        postalCode: "",
        legalEntity: "",
        foundedYear: "",
        employeesCount: "",
        status: "active",
        description: "",
        logo: "",
        taxId: "",
      },
      errors: {},
      touched: {},
      status: FormStatus.idle,
      message: "",
    });
  }

  function startEdit(company: Company) {
    state.set({
      data: {
        id: company.id,
        code: company.code || "",
        name: company.name || "",
        fullAddress: company.fullAddress || "",
        email: company.email?.censored || "",
        phone: company.phone?.censored || "",
        fax: company.fax?.censored || "",
        website: company.website || "",
        industry: company.industry || "",
        city: company.city || "",
        province: company.province || "",
        country: company.country || "",
        postalCode: company.postalCode || "",
        legalEntity: company.legalEntity || "",
        foundedYear: company.foundedYear != null ? String(company.foundedYear) : "",
        employeesCount: company.employeesCount != null ? String(company.employeesCount) : "",
        status: company.status || "active",
        description: company.description || "",
        logo: company.logo || "",
        taxId: company.taxId || "",
      },
      errors: {},
      touched: {},
      status: FormStatus.idle,
      message: "",
    });
  }

  function updateField(field: keyof CompanyFormState["data"], value: string) {
    state.update((curr) => ({
      ...curr,
      data: { ...curr.data, [field]: value },
      touched: { ...curr.touched, [field]: true },
      errors: { ...curr.errors, [field]: "" },
    }));
  }

  async function submitForm(): Promise<boolean> {
    const current = get(state);
    const isEditing = Boolean(current.data.id);

    // Validate with Zod
    const validation = companyFormSchema.safeParse(current.data);
    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach((issue) => {
        if (issue.path[0]) {
          fieldErrors[issue.path[0] as string] = issue.message;
        }
      });

      state.update((curr) => ({
        ...curr,
        errors: fieldErrors,
        status: FormStatus.error,
        message: "Mohon periksa kembali inputan formulir Anda.",
      }));
      return false;
    }

    state.update((curr) => ({
      ...curr,
      status: FormStatus.loading,
      message: "Menyimpan data perusahaan...",
    }));

    try {
      const serverUrl = resolveServerUrl();
      const validData = validation.data;

      if (isEditing && current.data.id) {
        const updateInput: UpdateCompanyInput = {
          name: validData.name,
          code: validData.code || undefined,
          fullAddress: validData.fullAddress || undefined,
          email: validData.email || undefined,
          phone: validData.phone || undefined,
          fax: validData.fax || undefined,
          website: validData.website || undefined,
          industry: validData.industry || undefined,
          city: validData.city || undefined,
          province: validData.province || undefined,
          country: validData.country || undefined,
          postalCode: validData.postalCode || undefined,
          legalEntity: validData.legalEntity || undefined,
          foundedYear: validData.foundedYear ?? undefined,
          employeesCount: validData.employeesCount ?? undefined,
          status: validData.status || undefined,
          description: validData.description || undefined,
          logo: validData.logo || undefined,
          taxId: validData.taxId || undefined,
        };
        const updated = await updateCompany(
          serverUrl,
          current.data.id,
          updateInput,
        );
        mainStore.updateCompanyInState(updated);
      } else {
        const createInput: CreateCompanyInput = {
          name: validData.name,
          code: validData.code || undefined,
          fullAddress: validData.fullAddress || undefined,
          email: validData.email || undefined,
          phone: validData.phone || undefined,
          fax: validData.fax || undefined,
          website: validData.website || undefined,
          industry: validData.industry || undefined,
          city: validData.city || undefined,
          province: validData.province || undefined,
          country: validData.country || undefined,
          postalCode: validData.postalCode || undefined,
          legalEntity: validData.legalEntity || undefined,
          foundedYear: validData.foundedYear ?? undefined,
          employeesCount: validData.employeesCount ?? undefined,
          status: validData.status || undefined,
          description: validData.description || undefined,
          logo: validData.logo || undefined,
          taxId: validData.taxId || undefined,
        };
        const created = await createCompany(serverUrl, createInput);
        mainStore.addCompany(created);
      }

      state.update((curr) => ({
        ...curr,
        status: FormStatus.success,
        message: isEditing
          ? "Profil perusahaan berhasil diperbarui!"
          : "Profil perusahaan berhasil dibuat!",
      }));
      return true;
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        status: FormStatus.error,
        message: error.message || "Gagal menyimpan data perusahaan.",
      }));
      return false;
    }
  }

  function dismissAlert() {
    state.update((curr) => ({
      ...curr,
      status: FormStatus.idle,
      message: "",
    }));
  }

  return {
    state,
    data,
    errors,
    touched,
    status,
    message,
    isLoading,
    startCreate,
    startEdit,
    updateField,
    submitForm,
    dismissAlert,
  };
}

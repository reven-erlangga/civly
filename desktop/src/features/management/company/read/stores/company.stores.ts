import { derived, writable } from "svelte/store";
import { invoke } from "@tauri-apps/api/core";
import type { Company, CompanyState } from "../../shared/types/company.type";
import {
  fetchCompanies,
  fetchCompanyById,
  deleteCompanyRemote,
} from "../../shared/services/company-repository.service";
import { uiState } from "$lib/stores/ui.svelte";
import { FormStatus } from "@shared/type/response.type";

const initialState: CompanyState = {
  companies: [],
  selectedCompany: null,
  searchQuery: "",
  showModal: false,
  showDetailModal: false,
  showConfirmDelete: false,
  meta: {
    loading: false,
    message: "",
    status: FormStatus.idle,
  },
};

let instance: ReturnType<typeof createCompanyStoreInternal> | null = null;

function createCompanyStoreInternal() {
  const state = writable<CompanyState>({ ...initialState });

  const companies = derived(state, ($state) => $state.companies);
  const selectedCompany = derived(state, ($state) => $state.selectedCompany);
  const searchQuery = derived(state, ($state) => $state.searchQuery);
  const showModal = derived(state, ($state) => $state.showModal);
  const showDetailModal = derived(state, ($state) => $state.showDetailModal);
  const showConfirmDelete = derived(state, ($state) => $state.showConfirmDelete);
  const isLoading = derived(state, ($state) => $state.meta.loading);
  const status = derived(state, ($state) => $state.meta.status);
  const message = derived(state, ($state) => $state.meta.message);

  const filteredCompanies = derived(
    [companies, searchQuery],
    ([$companies, $searchQuery]) => {
      const query = $searchQuery.trim().toLowerCase();
      if (!query) return $companies;
      return $companies.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          (c.code && c.code.toLowerCase().includes(query)) ||
          (c.fullAddress && c.fullAddress.toLowerCase().includes(query)) ||
          (c.email?.censored &&
            c.email.censored.toLowerCase().includes(query)) ||
          (c.phone?.censored && c.phone.censored.toLowerCase().includes(query)),
      );
    },
  );

  function setSearchQuery(query: string) {
    state.update((curr) => ({ ...curr, searchQuery: query }));
  }

  function openModal(company?: Company) {
    state.update((curr) => ({
      ...curr,
      selectedCompany: company || null,
      showModal: true,
    }));
  }

  function closeModal() {
    state.update((curr) => ({
      ...curr,
      selectedCompany: null,
      showModal: false,
    }));
  }

  // Helper mapping functions
  function mapCompanyFullToCompany(cf: any): Company {
    const emailCon = cf.contacts?.find((c: any) => (c.type || c.contact_type || "").toLowerCase() === "email");
    const phoneCon = cf.contacts?.find((c: any) => (c.type || c.contact_type || "").toLowerCase() === "phone");
    const faxCon = cf.contacts?.find((c: any) => (c.type || c.contact_type || "").toLowerCase() === "fax");
    
    const loc = cf.locations?.[0];
    const fullAddress = loc ? [loc.address_line1 || loc.addressLine1, loc.city].filter(Boolean).join(", ") : "";
    const c = cf.company || {};

    return {
      id: c.id,
      name: c.name,
      code: c.code || undefined,
      fullAddress: fullAddress || undefined,
      email: emailCon ? { id: String(emailCon.id), censored: emailCon.value, type: "Email" } : null,
      phone: phoneCon ? { id: String(phoneCon.id), censored: phoneCon.value, type: "Phone" } : null,
      fax: faxCon ? { id: String(faxCon.id), censored: faxCon.value, type: "Fax" } : null,
      website: c.website || undefined,
      industry: c.industry || undefined,
      city: c.city || undefined,
      province: c.province || undefined,
      country: c.country || undefined,
      postalCode: c.postal_code || c.postalCode || undefined,
      legalEntity: c.legal_entity || c.legalEntity || undefined,
      foundedYear: c.founded_year ?? c.foundedYear ?? undefined,
      employeesCount: c.employees_count ?? c.employeesCount ?? undefined,
      status: c.status || undefined,
      description: c.description || undefined,
      logo: c.logo || undefined,
      taxId: c.tax_id || c.taxId || undefined,
      createdAt: c.created_at || undefined,
      updatedAt: c.updated_at || undefined,
    };
  }

  function mapCompanyToCompanyFull(c: Company): any {
    const contacts = [];
    if (c.email) {
      contacts.push({
        type: "Email",
        value: c.email.censored,
        encrypt: false,
        censored: true,
      });
    }
    if (c.phone) {
      contacts.push({
        type: "Phone",
        value: c.phone.censored,
        encrypt: false,
        censored: true,
      });
    }
    if (c.fax) {
      contacts.push({
        type: "Fax",
        value: c.fax.censored,
        encrypt: false,
        censored: true,
      });
    }

    const locations = [];
    if (c.fullAddress) {
      locations.push({
        addressLine1: c.fullAddress,
      });
    }

    return {
      company: {
        id: c.id,
        name: c.name,
        code: c.code,
        status: c.status || "active",
        description: c.description,
        logo: c.logo,
        website: c.website,
        industry: c.industry,
        city: c.city,
        province: c.province,
        country: c.country,
        postal_code: c.postalCode,
        legal_entity: c.legalEntity,
        founded_year: c.foundedYear != null ? Number(c.foundedYear) : undefined,
        employees_count: c.employeesCount != null ? Number(c.employeesCount) : undefined,
        tax_id: c.taxId,
      },
      locations,
      contacts,
    };
  }

  async function openDetailModal(companyOrId: Company | string) {
    if (typeof companyOrId === "object") {
      state.update((curr) => ({
        ...curr,
        selectedCompany: companyOrId,
        showDetailModal: true,
      }));
      return;
    }

    state.update((curr) => ({
      ...curr,
      showDetailModal: true,
      selectedCompany: null,
      meta: { ...curr.meta, loading: true, status: FormStatus.loading },
    }));
    try {
      let currentDetail: Company | null = null;
      
      // 1. Fetch from SQLite
      const localDetailFull = await invoke<any>("get_company", { id: companyOrId });
      if (localDetailFull) {
        currentDetail = mapCompanyFullToCompany(localDetailFull);
        state.update((curr) => ({
          ...curr,
          selectedCompany: currentDetail,
          meta: { loading: false, status: FormStatus.success, message: "" },
        }));
      }

      // 2. Sync from backend in background
      if (typeof navigator !== "undefined" && navigator.onLine) {
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        const remoteDetail = await fetchCompanyById(serverUrl, companyOrId);
        
        // Save to SQLite
        const compFull = mapCompanyToCompanyFull(remoteDetail);
        await invoke("save_company_sync", { company: compFull });

        // Reload from SQLite
        const updatedLocalFull = await invoke<any>("get_company", { id: companyOrId });
        if (updatedLocalFull) {
          currentDetail = mapCompanyFullToCompany(updatedLocalFull);
        } else {
          currentDetail = remoteDetail;
        }

        state.update((curr) => ({
          ...curr,
          selectedCompany: currentDetail,
          meta: { loading: false, status: FormStatus.success, message: "" },
        }));
      }
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        meta: {
          loading: false,
          status: FormStatus.error,
          message: error.message || "Gagal memuat detail perusahaan.",
        },
      }));
    }
  }

  function openConfirmDelete(company: Company) {
    state.update((curr) => ({
      ...curr,
      selectedCompany: company,
      showConfirmDelete: true,
    }));
  }

  function closeConfirmDelete() {
    state.update((curr) => ({
      ...curr,
      showConfirmDelete: false,
    }));
  }

  async function deleteCompany(companyId: string): Promise<boolean> {
    try {
      const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
      const deleted = await deleteCompanyRemote(serverUrl, companyId);
      if (deleted) {
        state.update((curr) => ({
          ...curr,
          companies: curr.companies.filter((c) => c.id !== companyId),
          showConfirmDelete: false,
          selectedCompany: null,
        }));
      }
      return deleted;
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        meta: { loading: false, status: FormStatus.error, message: error.message || "Gagal menghapus perusahaan." },
      }));
      return false;
    }
  }

  function closeDetailModal() {
    state.update((curr) => ({
      ...curr,
      showDetailModal: false,
  showConfirmDelete: false,
    }));
  }

  async function loadCompanies() {
    state.update((curr) => ({
      ...curr,
      meta: { ...curr.meta, loading: true, status: FormStatus.loading },
    }));
    try {
      // 1. Fetch from SQLite
      const localListFull = await invoke<any[]>("list_companies");
      const mappedLocal = (localListFull || []).map(mapCompanyFullToCompany);
      state.update((curr) => ({
        ...curr,
        companies: mappedLocal,
        meta: { loading: false, status: FormStatus.success, message: "" },
      }));

      // 2. Sync from backend in background
      if (typeof navigator !== "undefined" && navigator.onLine) {
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        const remoteData = await fetchCompanies(serverUrl);

        // Save to SQLite
        for (const c of remoteData) {
          const compFull = mapCompanyToCompanyFull(c);
          await invoke("save_company_sync", { company: compFull });
        }

        // Reload from SQLite
        const updatedLocalListFull = await invoke<any[]>("list_companies");
        const updatedMappedLocal = (updatedLocalListFull || []).map(mapCompanyFullToCompany);
        state.update((curr) => ({
          ...curr,
          companies: updatedMappedLocal,
        }));
      }
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        meta: {
          loading: false,
          status: FormStatus.error,
          message: error.message || "Gagal memuat daftar perusahaan.",
        },
      }));
    }
  }

  function addCompany(company: Company) {
    state.update((curr) => ({
      ...curr,
      companies: [company, ...curr.companies],
    }));
  }

  function updateCompanyInState(company: Company) {
    state.update((curr) => ({
      ...curr,
      companies: curr.companies.map((c) => (c.id === company.id ? company : c)),
    }));
  }

  return {
    state,
    companies,
    selectedCompany,
    searchQuery,
    showModal,
    showDetailModal,
    showConfirmDelete,
    isLoading,
    status,
    message,
    filteredCompanies,
    setSearchQuery,
    openModal,
    closeModal,
    openDetailModal,
    closeDetailModal,
    openConfirmDelete,
    closeConfirmDelete,
    deleteCompany,
    loadCompanies,
    addCompany,
    updateCompanyInState,
    mapCompanyFullToCompany,
    mapCompanyToCompanyFull,
  };
}

export function createCompanyStore() {
  return (instance ??= createCompanyStoreInternal());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
  instance = null;
}

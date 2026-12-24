import { derived, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import { invoke } from "@tauri-apps/api/core";
import type { Company, CompanyState } from "../../shared/types/company.type";
import {
  fetchCompanies,
  deleteCompanyRemote,
} from "../../shared/services/company-repository.service";
import { uiState } from "$lib/stores/ui/ui.svelte";
import {
  isTauriRuntime,
  listCompanies,
  upsertCompany,
  mapStoredToCompany,
  type StoredCompanyFull,
} from "../../shared/services/local-company-store.util";
import { mapCompanyFullToCompany } from "../../shared/utils/company-mapper.util";
import { fetchCompaniesRemote } from "../../shared/services/company-repository.service";

/** Notify list pages that a mutation happened (they reload their own page). */
function notifyCompanyChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("civly:company-changed"));
  }
}
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { loadCompanyLocal, syncCompanyRemote } from "./company-detail.stores";
import { FormStatus } from "@shared/type/response.type";

/** Rows per `save_companies_sync` IPC call (one SQLite transaction each). */
const SYNC_BATCH_SIZE = 100;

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
      const local = await loadCompanyLocal(companyOrId);
      state.update((curr) => ({
        ...curr,
        selectedCompany: local,
        meta: { loading: false, status: FormStatus.success, message: "" },
      }));
      const remote = await syncCompanyRemote(companyOrId);
      if (remote) {
        state.update((curr) => ({
          ...curr,
          selectedCompany: remote,
          meta: { loading: false, status: FormStatus.success, message: "" },
        }));
      }
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        meta: {
          loading: false,
          status: FormStatus.error,
          message: error.message || t('company.loadDetailFailed'),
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
      const serverUrl = resolveServerUrl();
      const deleted = await deleteCompanyRemote(serverUrl, companyId);
      if (deleted) {
        state.update((curr) => ({
          ...curr,
          companies: curr.companies.filter((c) => c.id !== companyId),
          showConfirmDelete: false,
          selectedCompany: null,
        }));
      }
      if (deleted) notifyCompanyChanged();
      return deleted;
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        meta: { loading: false, status: FormStatus.error, message: error.message || t('company.deleteFailed') },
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
      // 1. Fetch from SQLite — routes through the localStorage fallback when
      // Tauri IPC is unavailable (plain-browser dev builds).
      const localListFull = isTauriRuntime() ? await invoke<any[]>("list_companies") : listCompanies();
      const mappedLocal = (localListFull || []).map(mapCompanyFullToCompany);
      state.update((curr) => ({
        ...curr,
        companies: mappedLocal,
        meta: { loading: false, status: FormStatus.success, message: "" },
      }));

      // 2. Sync from backend in background only when a server is configured.
      if (typeof navigator !== "undefined" && navigator.onLine && uiState.serverUrl?.trim()) {
        const serverUrl = resolveServerUrl();
        const remoteData = await fetchCompanies(serverUrl);

        // Save to SQLite in one transaction per batch
        if (isTauriRuntime()) {
          for (let i = 0; i < remoteData.length; i += SYNC_BATCH_SIZE) {
            const batch = remoteData
              .slice(i, i + SYNC_BATCH_SIZE)
              .map(mapCompanyToCompanyFull);
            await invoke("save_companies_sync", { companies: batch });
          }
        } else {
          for (const c of remoteData) {
            upsertCompany(mapCompanyToCompanyFull(c) as StoredCompanyFull);
          }
        }

        // Reload from SQLite
        const updatedLocalListFull = isTauriRuntime()
          ? await invoke<any[]>("list_companies")
          : listCompanies();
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
          message: error.message || t('company.loadListFailed'),
        },
      }));
    }
  }

  function addCompany(company: Company) {
    state.update((curr) => ({
      ...curr,
      companies: [company, ...curr.companies],
    }));
    notifyCompanyChanged();
  }

  function updateCompanyInState(company: Company) {
    state.update((curr) => ({
      ...curr,
      companies: curr.companies.map((c) => (c.id === company.id ? company : c)),
    }));
    notifyCompanyChanged();
  }

  /**
   * Pull remote companies into SQLite without loading the whole table into
   * memory. List pages reload their active page when the event fires.
   */
  async function syncFromRemote(): Promise<void> {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    if (!uiState.serverUrl?.trim()) return;
    const serverUrl = resolveServerUrl();
    if (!serverUrl) return;
    try {
      const remoteData = await fetchCompaniesRemote(serverUrl);
      if (isTauriRuntime()) {
        // Batch: one IPC + one transaction per 100 rows.
        for (let i = 0; i < remoteData.length; i += SYNC_BATCH_SIZE) {
          const batch = remoteData
            .slice(i, i + SYNC_BATCH_SIZE)
            .map(mapCompanyToCompanyFull);
          await invoke("save_companies_sync", { companies: batch });
        }
      } else {
        for (const c of remoteData) {
          upsertCompany(mapCompanyToCompanyFull(c) as StoredCompanyFull);
        }
      }
      notifyCompanyChanged();
    } catch {
      // Offline-first: remote refresh is best-effort.
    }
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
    syncFromRemote,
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

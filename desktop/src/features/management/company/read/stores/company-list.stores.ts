import { derived, get, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import { invoke } from "@tauri-apps/api/core";
import type { Company } from "../../shared/types/company.type";
import { mapCompanyFullToCompany } from "../../shared/utils/company-mapper.util";
import {
  isTauriRuntime,
  listCompanies,
} from "../../shared/services/local-company-store.util";

export const COMPANY_PAGE_SIZE = 50;

export interface CompanyListState {
  items: Company[];
  total: number;
  query: string;
  loading: boolean;
  loadingMore: boolean;
  error: string;
}

interface CompanyPageResponse {
  items: unknown[];
  total: number;
}

const initialState: CompanyListState = {
  items: [],
  total: 0,
  query: "",
  loading: false,
  loadingMore: false,
  error: "",
};

let instance: ReturnType<typeof createCompanyListStoreInternal> | null = null;

function matchesQuery(company: Company, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    company.name.toLowerCase().includes(q) ||
    (company.code || "").toLowerCase().includes(q) ||
    (company.fullAddress || "").toLowerCase().includes(q) ||
    (company.city || "").toLowerCase().includes(q)
  );
}

function createCompanyListStoreInternal() {
  const state = writable<CompanyListState>({ ...initialState });
  let requestId = 0;
  let searchTimer: ReturnType<typeof setTimeout> | null = null;

  const items = derived(state, ($state) => $state.items);
  const total = derived(state, ($state) => $state.total);
  const query = derived(state, ($state) => $state.query);
  const loading = derived(state, ($state) => $state.loading);
  const loadingMore = derived(state, ($state) => $state.loadingMore);
  const error = derived(state, ($state) => $state.error);
  const hasMore = derived(
    state,
    ($state) => $state.items.length < $state.total,
  );

  async function load(reset = true) {
    const current = get(state);
    const offset = reset ? 0 : current.items.length;
    const request = ++requestId;

    state.update((s) => ({
      ...s,
      loading: reset,
      loadingMore: !reset,
      error: "",
    }));

    try {
      let pageItems: Company[];
      let pageTotal: number;

      if (isTauriRuntime()) {
        const page = await invoke<CompanyPageResponse>("list_companies_page", {
          limit: COMPANY_PAGE_SIZE,
          offset,
          search: current.query.trim() || null,
        });
        pageItems = (page.items || []).map(mapCompanyFullToCompany);
        pageTotal = page.total;
      } else {
        // Browser dev fallback: filter the localStorage-backed list.
        const all = listCompanies()
          .filter((entry) => matchesQuery(mapCompanyFullToCompany(entry), current.query));
        pageTotal = all.length;
        pageItems = all
          .slice(offset, offset + COMPANY_PAGE_SIZE)
          .map(mapCompanyFullToCompany);
      }

      if (request !== requestId) return;

      state.update((s) => ({
        ...s,
        items: reset ? pageItems : [...s.items, ...pageItems],
        total: pageTotal,
        loading: false,
        loadingMore: false,
      }));
    } catch (e: any) {
      if (request !== requestId) return;
      state.update((s) => ({
        ...s,
        loading: false,
        loadingMore: false,
        error: e?.message || t('company.loadListFailed'),
      }));
    }
  }

  function loadMore() {
    const current = get(state);
    if (
      current.loading ||
      current.loadingMore ||
      current.items.length >= current.total
    ) {
      return;
    }
    return load(false);
  }

  function setQuery(next: string) {
    state.update((s) => ({ ...s, query: next }));
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchTimer = null;
      void load(true);
    }, 250);
  }

  function reload() {
    return load(true);
  }

  const handleChanged = () => {
    void load(true);
  };
  if (typeof window !== "undefined") {
    window.addEventListener("civly:company-changed", handleChanged);
  }

  function destroy() {
    if (searchTimer) clearTimeout(searchTimer);
    if (typeof window !== "undefined") {
      window.removeEventListener("civly:company-changed", handleChanged);
    }
  }

  function _reset() {
    requestId += 1;
    state.set({ ...initialState });
  }

  return {
    state,
    items,
    total,
    query,
    loading,
    loadingMore,
    error,
    hasMore,
    load,
    loadMore,
    setQuery,
    reload,
    destroy,
    _reset,
  };
}

export function createCompanyListStore() {
  return (instance ??= createCompanyListStoreInternal());
}

/** @internal Test helper to reset the singleton between tests. */
export function _resetCompanyListStore(): void {
  instance?.destroy();
  instance = null;
}

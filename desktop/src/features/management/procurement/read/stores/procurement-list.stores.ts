import { derived, get, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import { invoke } from "@tauri-apps/api/core";
import type { Procurement } from "../../shared/types/procurement.type";
import { pageProcurementsLocal } from "../../shared/services/local-procurement-store.util";

export const PROCUREMENT_PAGE_SIZE = 48;

export interface ProcurementListState {
  items: Procurement[];
  total: number;
  activeCount: number;
  completedCount: number;
  query: string;
  status: string;
  loading: boolean;
  loadingMore: boolean;
  error: string;
}

interface ProcurementPageResponse {
  items: Procurement[];
  total: number;
  activeCount: number;
  completedCount: number;
}

const initialState: ProcurementListState = {
  items: [],
  total: 0,
  activeCount: 0,
  completedCount: 0,
  query: "",
  status: "",
  loading: false,
  loadingMore: false,
  error: "",
};

let instance: ReturnType<typeof createProcurementListStoreInternal> | null =
  null;

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof (window as any).__TAURI_INTERNALS__ !== "undefined"
  );
}

function createProcurementListStoreInternal() {
  const state = writable<ProcurementListState>({ ...initialState });
  let requestId = 0;
  let searchTimer: ReturnType<typeof setTimeout> | null = null;

  const items = derived(state, ($state) => $state.items);
  const total = derived(state, ($state) => $state.total);
  const activeCount = derived(state, ($state) => $state.activeCount);
  const completedCount = derived(state, ($state) => $state.completedCount);
  const query = derived(state, ($state) => $state.query);
  const status = derived(state, ($state) => $state.status);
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
      if (!isTauriRuntime()) {
        // Browser mode: page the localStorage fallback like the SQLite command.
        const page = pageProcurementsLocal({
          limit: PROCUREMENT_PAGE_SIZE,
          offset,
          search: current.query.trim(),
          status: current.status,
        });
        if (request !== requestId) return;
        state.update((s) => ({
          ...s,
          items: reset ? page.items : [...s.items, ...page.items],
          total: page.total,
          activeCount: page.activeCount,
          completedCount: page.completedCount,
          loading: false,
          loadingMore: false,
        }));
        return;
      }

      const page = await invoke<ProcurementPageResponse>(
        "list_procurements_page",
        {
          limit: PROCUREMENT_PAGE_SIZE,
          offset,
          search: current.query.trim() || null,
          status: current.status || null,
        },
      );

      if (request !== requestId) return;

      state.update((s) => ({
        ...s,
        items: reset ? page.items ?? [] : [...s.items, ...(page.items ?? [])],
        total: page.total,
        activeCount: page.activeCount,
        completedCount: page.completedCount,
        loading: false,
        loadingMore: false,
      }));
    } catch (e: any) {
      if (request !== requestId) return;
      state.update((s) => ({
        ...s,
        loading: false,
        loadingMore: false,
        error: e?.message || t('procurement.loadListFailed'),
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

  function setStatus(next: string) {
    state.update((s) => ({ ...s, status: next === "All" ? "" : next }));
    void load(true);
  }

  function reload() {
    return load(true);
  }

  const handleChanged = () => {
    void load(true);
  };
  if (typeof window !== "undefined") {
    window.addEventListener("civly:procurement-changed", handleChanged);
  }

  function destroy() {
    if (searchTimer) clearTimeout(searchTimer);
    if (typeof window !== "undefined") {
      window.removeEventListener("civly:procurement-changed", handleChanged);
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
    activeCount,
    completedCount,
    query,
    status,
    loading,
    loadingMore,
    error,
    hasMore,
    load,
    loadMore,
    setQuery,
    setStatus,
    reload,
    destroy,
    _reset,
  };
}

export function createProcurementListStore() {
  return (instance ??= createProcurementListStoreInternal());
}

/** @internal Test helper to reset the singleton between tests. */
export function _resetProcurementListStore(): void {
  instance?.destroy();
  instance = null;
}

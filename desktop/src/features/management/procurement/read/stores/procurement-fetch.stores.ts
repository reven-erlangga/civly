import { derived, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import { invoke } from "@tauri-apps/api/core";
import type {
  Procurement,
  ProcurementListState,
} from "../../shared/types/procurement.type";
import {
  fetchProcurements,
  fetchProcurementById,
} from "../../shared/services/procurement-repository.service";
import { uiState } from "$lib/stores/ui/ui.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { FormStatus } from "@shared/type/response.type";
import {
  getProcurementLocal,
  isTauriRuntime,
  listProcurementsLocal,
  upsertProcurementSnapshotLocal,
} from "../../shared/services/local-procurement-store.util";

/** Rows per `save_procurements_sync` IPC call (one SQLite transaction each). */
const SYNC_BATCH_SIZE = 100;

const initialState: ProcurementListState = {
  data: [],
  selected: null,
  meta: { loading: false, message: "", status: FormStatus.idle },
  error: null,
};

let instance: ReturnType<typeof createProcurementFetchStoreInternal> | null =
  null;

function createProcurementFetchStoreInternal() {
  const state = writable<ProcurementListState>({ ...initialState });

  // Short idempotency window: if the splash screen preloaded the list moments
  // ago, don't immediately re-fetch when the dashboard/page mounts. A manual
  // refresh (or any load later than this window) still fetches fresh data.
  let lastLoadedAt = 0;
  const IDEMPOTENCY_WINDOW_MS = 5000;

  const _data = derived(state, ($s) => $s.data);
  const _selected = derived(state, ($s) => $s.selected);
  const meta = derived(state, ($s) => $s.meta);
  const error = derived(state, ($s) => $s.error);
  const isLoading = derived(
    state,
    ($s) => $s.meta.status === FormStatus.loading,
  );

  // Expose a getter so Svelte 5 templates can use $storeName pattern
  function getData() {
    return _data;
  }
  function getSelected() {
    return _selected;
  }

  async function loadAll() {
    const now = Date.now();
    if (now - lastLoadedAt < IDEMPOTENCY_WINDOW_MS) return;
    lastLoadedAt = now;
    state.update((s) => ({
      ...s,
      meta: {
        loading: true,
        message: "Memuat data...",
        status: FormStatus.loading,
      },
      error: null,
    }));
    try {
      // 1. Fetch from internal SQLite DB first for immediate display
      const localData = isTauriRuntime()
        ? await invoke<Procurement[]>("list_procurements")
        : listProcurementsLocal();
      state.update((s) => ({
        ...s,
        data: localData || [],
        meta: { loading: false, message: "", status: FormStatus.success },
      }));

      // 2. If online AND a server is explicitly configured, sync from backend
      // GraphQL in background. Unconfigured installs stay local-only (no probe
      // to the dev fallback endpoint).
      const configuredServer = uiState.serverUrl?.trim();
      if (typeof navigator !== "undefined" && navigator.onLine && configuredServer) {
        const serverUrl = resolveServerUrl();
        const remoteData = await fetchProcurements(serverUrl);
        
        // Save locally: one SQLite transaction per batch, or localStorage rows.
        if (isTauriRuntime()) {
          for (let i = 0; i < remoteData.length; i += SYNC_BATCH_SIZE) {
            const batch = remoteData.slice(i, i + SYNC_BATCH_SIZE);
            await invoke("save_procurements_sync", { procurements: batch });
          }
        } else {
          for (const procurement of remoteData) upsertProcurementSnapshotLocal(procurement);
        }

        // Reload local data to update state
        const updatedLocalData = isTauriRuntime()
          ? await invoke<Procurement[]>("list_procurements")
          : listProcurementsLocal();
        state.update((s) => ({
          ...s,
          data: updatedLocalData || [],
        }));
      }
    } catch (err: any) {
      state.update((s) => ({
        ...s,
        meta: {
          loading: false,
          message: err.message || t('procurement.loadDataFailed'),
          status: FormStatus.error,
        },
        error: err.message || t('procurement.loadDataFailed'),
      }));
    }
  }

  async function loadById(id: string) {
    state.update((s) => ({
      ...s,
      meta: {
        loading: true,
        message: "Memuat detail...",
        status: FormStatus.loading,
      },
      error: null,
    }));
    try {
      let currentResult: Procurement | null = null;

      // 1. Fetch from internal SQLite DB first
      const localDetail = isTauriRuntime()
        ? await invoke<Procurement | null>("get_procurement", { id })
        : getProcurementLocal(id);
      if (localDetail) {
        currentResult = localDetail;
        state.update((s) => ({
          ...s,
          selected: localDetail,
          meta: { loading: false, message: "", status: FormStatus.success },
        }));
      }

      // 2. If online AND a server is configured, sync detail from backend.
      const configuredServer = uiState.serverUrl?.trim();
      if (typeof navigator !== "undefined" && navigator.onLine && configuredServer) {
        const serverUrl = resolveServerUrl();
        const remoteDetail = await fetchProcurementById(serverUrl, id);

        if (isTauriRuntime()) {
          // Save to SQLite
          await invoke("save_procurement_sync", { procurement: remoteDetail });
        } else {
          upsertProcurementSnapshotLocal(remoteDetail);
        }

        // Reload the local copy
        const updatedDetail = isTauriRuntime()
          ? await invoke<Procurement | null>("get_procurement", { id })
          : getProcurementLocal(id);
        currentResult = updatedDetail || remoteDetail;
        
        state.update((s) => ({
          ...s,
          selected: currentResult,
          meta: { loading: false, message: "", status: FormStatus.success },
        }));
      }

      return currentResult;
    } catch (err: any) {
      state.update((s) => ({
        ...s,
        meta: {
          loading: false,
          message: err.message || t('procurement.loadDetailFailed'),
          status: FormStatus.error,
        },
        error: err.message || t('procurement.loadDetailFailed'),
      }));
      return null;
    }
  }

  function notifyProcurementChanged() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("civly:procurement-changed"));
    }
  }

  function addToList(procurement: Procurement) {
    state.update((s) => ({ ...s, data: [procurement, ...s.data] }));
    notifyProcurementChanged();
  }

  function updateInList(procurement: Procurement) {
    state.update((s) => ({
      ...s,
      data: s.data.map((p) => (p.id === procurement.id ? procurement : p)),
    }));
    notifyProcurementChanged();
  }

  function removeFromList(id: string) {
    state.update((s) => ({
      ...s,
      data: s.data.filter((p) => p.id !== id),
      selected: s.selected?.id === id ? null : s.selected,
    }));
    notifyProcurementChanged();
  }

  function setSelected(procurement: Procurement | null) {
    state.update((s) => ({ ...s, selected: procurement }));
  }

  return {
    state,
    data: _data,
    selected: _selected,
    meta,
    error,
    isLoading,
    getData: () => _data,
    getSelected: () => _selected,
    loadAll,
    loadById,
    addToList,
    updateInList,
    removeFromList,
    setSelected,
  };
}

export function createProcurementFetchStore() {
  return (instance ??= createProcurementFetchStoreInternal());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
  instance = null;
}

import { invoke } from "@tauri-apps/api/core";
import { t } from "$lib/utils/i18n";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import {
  formatGraphqlUrl,
  getDeviceHeaders,
  registerSyncMutation,
  syncMutation,
  enqueueAndSync,
} from "@shared/utils/sync.util";
import { LIST_PROCUREMENTS_QUERY } from "../../read/graphql/list-procurements.graphql";import { GET_PROCUREMENT_QUERY } from "../../read/graphql/get-procurement.graphql";
import { CREATE_PROCUREMENT_MUTATION } from "../../create/graphql/create-procurement.graphql";
import { UPDATE_PROCUREMENT_MUTATION } from "../../edit/graphql/update-procurement.graphql";
import { DELETE_PROCUREMENT_MUTATION } from "../../remove/graphql/delete-procurement.graphql";
import {
  createProcurementLocal,
  deleteProcurementLocal as deleteProcurementFallback,
  getProcurementLocal,
  isTauriRuntime,
  listProcurementsLocal,
  markProcurementStoredLocal,
  updateProcurementLocal as updateProcurementFallback,
  upsertProcurementSnapshotLocal,
} from "./local-procurement-store.util";

// Register mutations for offline queue processing
registerSyncMutation("procurement", "create", CREATE_PROCUREMENT_MUTATION);
registerSyncMutation("procurement", "update", UPDATE_PROCUREMENT_MUTATION);
registerSyncMutation("procurement", "delete", DELETE_PROCUREMENT_MUTATION);
import type {
  Procurement,
  CreateProcurementInput,
  UpdateProcurementInput,
  ListProcurementsData,
  GetProcurementData,
  GetProcurementVariables,
  CreateProcurementData,
  CreateProcurementVariables,
  UpdateProcurementData,
  UpdateProcurementVariables,
} from "../types/procurement.type";

/** Rows per `save_procurements_sync` IPC call (one SQLite transaction each). */
const SYNC_BATCH_SIZE = 100;

function normalizeError(error: unknown, endpoint: string): Error {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (
      msg.includes("failed to fetch") ||
      msg.includes("networkerror") ||
      msg.includes("network error") ||
      msg.includes("load error")
    ) {
      return new Error(
        `Tidak dapat terhubung ke server (${endpoint}). Pastikan server backend sudah berjalan.`,
      );
    }
    return error;
  }
  return new Error(String(error));
}

// ======================== DELETE TOMBSTONES ========================

// Rows deleted locally but whose delete has not reached the backend yet are
// tracked here so a stale backend list cannot resurrect them on reload.
const DELETED_IDS_KEY = "civly_deleted_procurement_ids";

function getDeletedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_IDS_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function addDeletedId(id: string) {
  const ids = getDeletedIds();
  ids.add(id);
  localStorage.setItem(DELETED_IDS_KEY, JSON.stringify([...ids]));
}

// Drop tombstones for ids the backend no longer returns (delete synced)
function pruneDeletedIds(remoteIds: string[]) {
  const remote = new Set(remoteIds);
  const keep = [...getDeletedIds()].filter((id) => remote.has(id));
  localStorage.setItem(DELETED_IDS_KEY, JSON.stringify(keep));
}

// ======================== LOCAL SQLITE (Tauri) ========================

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timed out waiting for ${label}`)), ms);
    p.then((v) => { clearTimeout(t); resolve(v); })
     .catch((e) => { clearTimeout(t); reject(e); });
  });
}

export async function fetchProcurementsLocal(): Promise<Procurement[]> {
  if (!isTauriRuntime()) return listProcurementsLocal();
  try {
    return await withTimeout(invoke<Procurement[]>("list_procurements"), 8000, "list_procurements");
  } catch (e) {
    console.warn("Failed to load procurements from local DB:", e);
    return [];
  }
}

export async function saveProcurementLocal(input: CreateProcurementInput): Promise<Procurement | null> {
  if (!isTauriRuntime()) return createProcurementLocal(input);
  try {
    const payload = {
      name: input.name,
      description: input.description || null,
      budget: input.budget,
      deadline: input.deadline || null,
      startDate: input.startDate || null,
      priority: input.priority || "Medium",
      category: input.category || null,
      currency: input.currency || null,
      location: input.location || null,
      progress: Number(input.progress ?? 0) || 0,
      serviceProvider: input.serviceProvider || null,
      clientId: input.clientId || input.companyId || null,
      companyId: input.companyId || input.clientId || null,
      officerName: input.officerName || null,
      officerTitle: input.officerTitle || null,
      officerPhone: input.officerPhone || null,
      officerEmail: input.officerEmail || null,
    };
    return await withTimeout(invoke<Procurement>("create_procurement", { payload }), 8000, "create_procurement");
  } catch (e: any) {
    const msg = e?.message || String(e);
    console.warn("saveProcurementLocal failed:", e);
    throw new Error(t('procurement.saveToLocalFailedMsg', { reason: msg }));
  }
}

export async function updateProcurementLocal(id: string, input: UpdateProcurementInput): Promise<void> {
  if (!isTauriRuntime()) {
    updateProcurementFallback(id, input);
    return;
  }
  try {
    const payload: any = {};
    if (input.name !== undefined) payload.name = input.name;
    if (input.description !== undefined) payload.description = input.description;
    if (input.budget !== undefined) payload.budget = input.budget;
    if (input.deadline !== undefined) payload.deadline = input.deadline;
    if (input.startDate !== undefined) payload.startDate = input.startDate;
    if (input.priority !== undefined) payload.priority = input.priority;
    if (input.status !== undefined) payload.status = input.status;
    if (input.category !== undefined) payload.category = input.category;
    if (input.currency !== undefined) payload.currency = input.currency;
    if (input.location !== undefined) payload.location = input.location;
    if (input.progress !== undefined) payload.progress = Number(input.progress) || 0;
    if (input.serviceProvider !== undefined) payload.serviceProvider = input.serviceProvider;
    if (input.officerName !== undefined) payload.officerName = input.officerName;
    if (input.officerTitle !== undefined) payload.officerTitle = input.officerTitle;
    if (input.officerPhone !== undefined) payload.officerPhone = input.officerPhone;
    if (input.officerEmail !== undefined) payload.officerEmail = input.officerEmail;
    if (input.notes !== undefined) payload.notes = input.notes;
    if (input.clientId !== undefined) payload.clientId = input.clientId;
    if (input.companyId !== undefined) payload.companyId = input.companyId;
    if (input.companyId !== undefined && input.clientId === undefined) payload.clientId = input.companyId;
    if (input.clientId !== undefined && input.companyId === undefined) payload.companyId = input.clientId;
    await invoke("update_procurement", { id, payload });
  } catch (e) {
    console.warn("updateProcurementLocal failed:", e);
  }
}

export async function deleteProcurementLocal(id: string): Promise<void> {
  if (!isTauriRuntime()) {
    deleteProcurementFallback(id);
    return;
  }
  try {
    await invoke("delete_procurement", { id });
  } catch (e) {
    console.warn("deleteProcurementLocal failed:", e);
  }
}

export async function markProcurementStored(id: string): Promise<void> {
  if (!isTauriRuntime()) {
    markProcurementStoredLocal(id);
    return;
  }
  try {
    await invoke("mark_procurement_stored", { id });
  } catch (e) {
    console.warn("mark_procurement_stored failed:", e);
  }
}

// ======================== BACKEND SYNC (GraphQL) ========================

/** Load from local DB first, then try backend in background */
export async function fetchProcurements(
  serverUrl: string,
): Promise<Procurement[]> {
  // 1. Load from local DB
  const localData = await fetchProcurementsLocal();
  if (!serverUrl) return localData;

  // 2. Try backend in background
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.query<ListProcurementsData>({
      query: LIST_PROCUREMENTS_QUERY,
      fetchPolicy: "network-only",
      context: { headers },
    });

    const remoteData: Procurement[] = result.data?.procurements ?? [];
    const deletedIds = getDeletedIds();

    // Skip rows still pending delete sync so they cannot resurrect
    const surviving = remoteData.filter((p) => !deletedIds.has(p.id));
    pruneDeletedIds(remoteData.map((p) => p.id));

    // Persist locally: one SQLite transaction per batch in Tauri, localStorage
    // rows in the browser.
    if (isTauriRuntime()) {
      for (let i = 0; i < surviving.length; i += SYNC_BATCH_SIZE) {
        const batch = surviving.slice(i, i + SYNC_BATCH_SIZE);
        await invoke("save_procurements_sync", { procurements: batch }).catch(() => {});
      }
    } else {
      for (const procurement of surviving) upsertProcurementSnapshotLocal(procurement);
    }

    // Reload merged from SQLite
    const merged = await fetchProcurementsLocal();
    return merged.filter((p) => !deletedIds.has(p.id));
  } catch {
    return localData.filter((p) => !getDeletedIds().has(p.id));
  }
}

export async function fetchProcurementById(
  serverUrl: string,
  id: string,
): Promise<Procurement> {
  if (!serverUrl || !id)
    throw new Error(t('procurement.serverAndIdRequired'));
  if (getDeletedIds().has(id)) throw new Error(t('procurement.notFoundPeriod'));
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.query<
      GetProcurementData,
      GetProcurementVariables
    >({
      query: GET_PROCUREMENT_QUERY,
      variables: { id },
      fetchPolicy: "network-only",
      context: { headers },
    });

    if (!result.data?.procurementDetail) {
      throw new Error(t('procurement.notFoundPeriod'));
    }

    const remoteDetail = result.data.procurementDetail;
    // Save locally, then return the local copy (SQLite in Tauri, localStorage
    // in a plain browser).
    if (isTauriRuntime()) {
      await invoke("save_procurement_sync", { procurement: remoteDetail }).catch(() => {});
      const localDetail = await invoke<Procurement | null>("get_procurement", { id }).catch(() => null);
      return localDetail || remoteDetail;
    }
    upsertProcurementSnapshotLocal(remoteDetail);
    return getProcurementLocal(id) || remoteDetail;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}

/** Save to local SQLite FIRST, then queue sync to backend */
export async function createProcurement(
  serverUrl: string,
  input: CreateProcurementInput,
): Promise<Procurement> {
  // 1. Save to local SQLite first
  const localProcurement = await saveProcurementLocal(input);
  if (!localProcurement) throw new Error(t('procurement.saveLocalFailed'));

  // 2. Queue sync to backend (fire-and-forget)
  if (serverUrl) {
    syncMutation<{ createProcurement: Procurement }>(
      CREATE_PROCUREMENT_MUTATION,
      { input },
      "procurement",
      "create",
      serverUrl
    ).then(result => {
      if (result.success && result.data?.createProcurement) {
        markProcurementStored(localProcurement.id);
      }
    }).catch(() => {});
  }

  return localProcurement;
}

/** Update local SQLite FIRST, then queue sync */
export async function updateProcurement(
  serverUrl: string,
  id: string,
  input: UpdateProcurementInput,
): Promise<Procurement> {
  // 1. Update local SQLite first
  await updateProcurementLocal(id, input);

  // 2. Queue sync to backend (fire-and-forget)
  if (serverUrl) {
    syncMutation<{ updateProcurement: Procurement }>(
      UPDATE_PROCUREMENT_MUTATION,
      { id, input },
      "procurement",
      "update",
      serverUrl
    ).then(result => {
      if (result.success && result.data?.updateProcurement) {
        markProcurementStored(id);
      }
    }).catch(() => {});
  }

  // 3. Reload the local copy for fresh data
  if (!isTauriRuntime()) {
    return getProcurementLocal(id) ?? ({ id, ...input } as unknown as Procurement);
  }
  try {
    const localDetail = await invoke<Procurement | null>("get_procurement", { id });
    if (localDetail) return localDetail;
  } catch {}

  return { id, ...input } as unknown as Procurement;
}

/** Delete from local SQLite FIRST, then queue sync */
export async function deleteProcurement(
  serverUrl: string,
  id: string,
): Promise<boolean> {
  // 1. Tombstone first so a stale backend list cannot resurrect the row
  addDeletedId(id);

  // 2. Delete from local SQLite first
  await deleteProcurementLocal(id);

  // 3. Queue sync to backend (fire-and-forget)
  if (serverUrl) {
    enqueueAndSync("procurement", "delete", { id }, serverUrl).catch(() => {});
  }
  return true;
}

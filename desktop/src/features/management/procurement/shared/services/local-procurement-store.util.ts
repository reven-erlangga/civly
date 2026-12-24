import { t } from "$lib/utils/i18n";
import type {
  CreateProcurementInput,
  Procurement,
  UpdateProcurementInput,
} from "../types/procurement.type";
import { ProcurementPriority, ProcurementStatus } from "../types/procurement.type";
import {
  isTauriRuntime,
  listCompanies,
} from "@features/management/company/shared/services/local-company-store.util";

/**
 * Browser fallback for procurement persistence.
 *
 * In the Tauri desktop shell procurement rows live in local SQLite via
 * `invoke("create_procurement")` etc. A plain browser (`pnpm dev`, Playwright,
 * the agentic e2e run) has no `__TAURI_INTERNALS__`, so every `invoke` throws
 * "Cannot read properties of undefined (reading 'invoke')" — which surfaced as
 * "Gagal menyimpan pengadaan ke penyimpanan lokal: ...".
 *
 * This module mirrors the Rust row shape in a single reserved localStorage key.
 * The desktop app never reads it; the service layer routes here only when
 * `isTauriRuntime()` is false.
 */

export const PROCUREMENT_STORE_KEY = "civly_local_procurements";

export { isTauriRuntime };

function readAll(): Procurement[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(PROCUREMENT_STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Procurement[]) : [];
  } catch {
    return [];
  }
}

function writeAll(items: Procurement[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(PROCUREMENT_STORE_KEY, JSON.stringify(items));
  } catch {
    // Quota / private mode: non-fatal, same as the company fallback.
  }
}

function newId(): string {
  try {
    const uuid = globalThis.crypto?.randomUUID?.();
    if (uuid) return uuid;
  } catch {}
  return `p-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function newCode(id: string): string {
  return `PROJ-${id.slice(0, 6).toUpperCase()}`;
}

/** Resolve the owning company (the app's t('quickCreate.company')) for display. */
function resolveCompany(clientId?: string): { id: string; name: string } | null {
  if (!clientId) return null;
  try {
    const match = listCompanies().find((entry) => entry.company?.id === clientId);
    if (!match) return null;
    return { id: match.company.id, name: match.company.name };
  } catch {
    return null;
  }
}

function officerFrom(input: {
  officerName?: string;
  officerTitle?: string;
  officerPhone?: string;
  officerEmail?: string;
}) {
  if (!input.officerName && !input.officerTitle) return null;
  return {
    id: "",
    name: input.officerName ?? "",
    title: input.officerTitle,
    phone: input.officerPhone ? { id: "", censored: input.officerPhone, type: "Phone" } : null,
    email: input.officerEmail ? { id: "", censored: input.officerEmail, type: "Email" } : null,
  };
}

export function listProcurementsLocal(): Procurement[] {
  return readAll().sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export function getProcurementLocal(id: string): Procurement | null {
  return readAll().find((item) => item.id === id) ?? null;
}

export function createProcurementLocal(input: CreateProcurementInput): Procurement {
  const id = newId();
  const company = resolveCompany(input.clientId);
  const record: Procurement = {
    id,
    code: newCode(id),
    name: input.name,
    description: input.description,
    budget: input.budget,
    deadline: input.deadline,
    startDate: input.startDate,
    status: ProcurementStatus.Draft,
    priority: input.priority ?? ProcurementPriority.Medium,
    category: input.category,
    currency: input.currency,
    location: input.location,
    progress: input.progress ?? 0,
    serviceProvider: input.serviceProvider,
    clientId: input.clientId,
    client: company,
    companyId: company?.id,
    company: company,
    officer: officerFrom(input),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  writeAll([record, ...readAll()]);
  return record;
}

/** Merge partial updates into an existing row (no-op when the id is unknown). */
export function updateProcurementLocal(
  id: string,
  input: UpdateProcurementInput,
): void {
  const items = readAll();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return;

  const current = items[index];
  const company = input.clientId !== undefined ? resolveCompany(input.clientId) : undefined;
  const officer =
    input.officerName !== undefined || input.officerTitle !== undefined
      ? officerFrom({
          officerName: input.officerName ?? current.officer?.name,
          officerTitle: input.officerTitle ?? current.officer?.title,
          officerPhone: input.officerPhone ?? current.officer?.phone?.censored,
          officerEmail: input.officerEmail ?? current.officer?.email?.censored,
        })
      : current.officer;

  items[index] = {
    ...current,
    ...input,
    clientId: input.clientId !== undefined ? input.clientId : current.clientId,
    client: company !== undefined ? company : current.client,
    companyId: company !== undefined ? company?.id : current.companyId,
    company: company !== undefined ? company : current.company,
    officer,
    updatedAt: new Date().toISOString(),
  };
  writeAll(items);
}

export function deleteProcurementLocal(id: string): void {
  writeAll(readAll().filter((item) => item.id !== id));
}

/** Insert/replace a full row coming from the backend (mirrors save_procurement_sync). */
export function upsertProcurementSnapshotLocal(procurement: Procurement): void {
  const items = readAll();
  const index = items.findIndex((item) => item.id === procurement.id);
  if (index === -1) items.unshift(procurement);
  else items[index] = procurement;
  writeAll(items);
}

/** Browser has no sync queue metadata, so this is a no-op. */
export function markProcurementStoredLocal(_id: string): void {}

export interface ProcurementLocalPage {
  items: Procurement[];
  total: number;
  activeCount: number;
  completedCount: number;
}

/** Local paging + filtering, mirroring `list_procurements_page`. */
export function pageProcurementsLocal(params: {
  limit: number;
  offset: number;
  search?: string;
  status?: string;
}): ProcurementLocalPage {
  const search = (params.search ?? "").trim().toLowerCase();
  const status = (params.status ?? "").trim();
  const all = listProcurementsLocal();

  const filtered = all.filter((item) => {
    const matchesStatus = !status || item.status === status;
    const matchesSearch =
      !search ||
      item.name.toLowerCase().includes(search) ||
      (item.description ?? "").toLowerCase().includes(search);
    return matchesStatus && matchesSearch;
  });

  return {
    items: filtered.slice(params.offset, params.offset + params.limit),
    total: filtered.length,
    activeCount: all.filter((item) => item.status === ProcurementStatus.Active).length,
    completedCount: all.filter((item) => item.status === ProcurementStatus.Completed).length,
  };
}

/** @internal Test helper to reset the store between tests. */
export function _resetProcurementStore(): void {
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(PROCUREMENT_STORE_KEY);
  }
}

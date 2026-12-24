import { invoke } from "@tauri-apps/api/core";
import { t } from "$lib/utils/i18n";
import { createCompanyStore } from "./company.stores";
import {
    fetchCompanyById,
    uploadCompanyLogo,
} from "../../shared/services/company-repository.service";
import { uiState } from "$lib/stores/ui/ui.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import type { Company } from "../../shared/types/company.type";
import {
    findCompany,
    isTauriRuntime,
    upsertCompany,
} from "../../shared/services/local-company-store.util";

/**
 * Detail-level data plumbing for the company detail view.
 * Shared by `CompanyDetail.svelte` and `company.stores.ts#openDetailModal`
 * so the SQLite → map → online-sync → save → reload flow lives in one place.
 */

/** Load one company from SQLite (instant local paint). */
export async function loadCompanyLocal(companyId: string): Promise<Company | null> {
    const store = createCompanyStore();
    // Browser build: the detail must resolve from the localStorage table too,
    // otherwise clicking a company shows t('company.notFound').
    if (!isTauriRuntime()) {
        const local = findCompany(companyId);
        return local ? store.mapCompanyFullToCompany(local) : null;
    }
    const localFull = await invoke<any>("get_company", { id: companyId });
    return localFull ? store.mapCompanyFullToCompany(localFull) : null;
}

/**
 * Sync one company from the backend in background (save → reload → map).
 * Returns null when offline so callers keep the local value.
 */
export async function syncCompanyRemote(companyId: string): Promise<Company | null> {
    if (typeof navigator === "undefined" || !navigator.onLine) return null;
    const serverUrl = resolveServerUrl();
    if (!serverUrl) return null;
    const store = createCompanyStore();
    const remote = await fetchCompanyById(serverUrl, companyId);
    const compFull = store.mapCompanyToCompanyFull(remote);

    if (!isTauriRuntime()) {
        upsertCompany(compFull as any);
        const updated = findCompany(companyId);
        return updated ? store.mapCompanyFullToCompany(updated) : remote;
    }

    await invoke("save_company_sync", { company: compFull });

    const updated = await invoke<any>("get_company", { id: companyId });
    return updated ? store.mapCompanyFullToCompany(updated) : remote;
}

function readAsDataURL(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

/**
 * Validate, read, optionally upload, persist and register a company logo.
 * Returns the updated company, or null when the file is invalid
 * (non-image / over 2 MB) — same silent-ignore contract as before.
 */
export async function saveCompanyLogo(company: Company, file: File): Promise<Company | null> {
    if (!file.type.startsWith("image/")) return null;
    if (file.size > 2 * 1024 * 1024) return null;

    const store = createCompanyStore();
    const dataUrl = await readAsDataURL(file);

    let logoUrl = dataUrl;
    if (uiState.isBackendConnected) {
        const serverUrl = resolveServerUrl();
        const url = await uploadCompanyLogo(serverUrl, file);
        if (url) logoUrl = url;
    }

    const updated = { ...company, logo: logoUrl };
    store.updateCompanyInState(updated);

    const compFull = store.mapCompanyToCompanyFull(updated);
    if (!isTauriRuntime()) {
        upsertCompany(compFull as any);
        return updated;
    }
    await invoke("save_company_sync", { company: compFull });
    return updated;
}

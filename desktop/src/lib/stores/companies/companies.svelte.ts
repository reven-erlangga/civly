import { invoke } from "@tauri-apps/api/core";
import { uiState } from "../ui/ui.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";

export interface Company {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    description?: string;
    status?: string;
    pic?: string;
    logo?: string;
    is_store?: boolean;
    created_at?: string;
    updated_at?: string;
}

interface CompanyFull {
    company: Company;
    locations: any[];
    contacts: any[];
}

class CompaniesState {
    companies = $state<Company[]>([]);
    loaded = $state(false);
    private loadPromise: Promise<void> | null = null;

    constructor() {
        // No eager load: dashboard/search now use lightweight summaries and
        // SQL search. Call `load()` explicitly if full rows are ever needed.
    }

    /**
     * Load companies from Tauri local SQLite.
     *
     * The constructor and the splash bootstrap both call this; sharing the
     * in-flight promise avoids two `list_companies` queries at startup.
     */
    async load(force = false) {
        if (this.loaded && !force) return;
        if (this.loadPromise) return this.loadPromise;

        this.loadPromise = this.loadFromSqlite().finally(() => {
            this.loadPromise = null;
        });
        return this.loadPromise;
    }

    private async loadFromSqlite() {
        try {
            const items = await invoke<CompanyFull[]>("list_companies");
            this.companies = (items || []).map((cf: any) => {
                const c = cf?.company || cf || {};
                return {
                    id: c.id,
                    name: c.name,
                    description: c.description || undefined,
                    pic: c.pic || undefined,
                    status: c.status || undefined,
                    logo: c.logo || undefined,
                    is_store: c.is_store,
                    created_at: c.created_at || undefined,
                    updated_at: c.updated_at || undefined,
                };
            });
            this.loaded = true;
        } catch (e) {
            console.warn("Failed to load companies from SQLite:", e);
        }
    }

    getCompanyName(id: string | null | undefined, fallback?: string) {
        if (!id) return fallback ?? "Unknown";
        const found = this.companies.find((c) => c.id === id);
        if (found) return found.name;
        this.load(true).catch(() => {});
        return fallback ?? "Unknown";
    }

    addCompany(input: Omit<Company, "id">) {
        this.load();
        const serverUrl = resolveServerUrl();
        
        invoke<CompanyFull>("create_company", {
            payload: {
                name: input.name,
                description: input.description || null,
                pic: input.pic || null,
                status: input.status || "active",
                logo: input.logo || null,
            }
        })
            .then((cf) => {
                const company: Company = {
                    id: cf.company.id,
                    name: cf.company.name,
                    description: cf.company.description || undefined,
                    pic: cf.company.pic || undefined,
                    status: cf.company.status || undefined,
                    logo: cf.company.logo || undefined,
                    is_store: cf.company.is_store,
                    created_at: cf.company.created_at || undefined,
                    updated_at: cf.company.updated_at || undefined,
                };
                this.companies = [company, ...this.companies];
                import("@shared/utils/sync.util").then(({ enqueueAndSync }) => {
                    enqueueAndSync("company", "create", company, serverUrl).catch(() => {});
                });
            })
            .catch(console.error);
    }

    updateCompany(id: string, patch: Partial<Omit<Company, "id">>) {
        this.load();
        const serverUrl = resolveServerUrl();
        
        invoke<CompanyFull>("update_company", { id, payload: patch })
            .then(() => {
                this.companies = this.companies.map((c) =>
                    c.id === id ? { ...c, ...patch } : c
                );
                import("@shared/utils/sync.util").then(({ enqueueAndSync }) => {
                    enqueueAndSync("company", "update", { id, ...patch }, serverUrl).catch(() => {});
                });
            })
            .catch(console.error);
    }

    deleteCompany(id: string) {
        this.load();
        const serverUrl = resolveServerUrl();
        
        invoke("delete_company", { id })
            .then(() => {
                this.companies = this.companies.filter((c) => c.id !== id);
                import("@shared/utils/sync.util").then(({ enqueueAndSync }) => {
                    enqueueAndSync("company", "delete", { id }, serverUrl).catch(() => {});
                });
            })
            .catch(console.error);
    }
}

export const companiesState = new CompaniesState();

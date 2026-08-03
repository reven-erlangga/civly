import { invoke } from "@tauri-apps/api/core";
import { uiState } from "./ui.svelte";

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

    constructor() {
        // Load companies from Tauri SQLite on init
        this.load().catch(() => {});
    }

    /**
     * Load companies from Tauri local SQLite.
     */
    async load() {
        if (this.loaded) return;
        try {
            const items = await invoke<CompanyFull[]>("list_companies");
            this.companies = (items || []).map((cf) => ({
                id: cf.company.id,
                name: cf.company.name,
                description: cf.company.description || undefined,
                pic: cf.company.pic || undefined,
                status: cf.company.status || undefined,
                logo: cf.company.logo || undefined,
                is_store: cf.company.is_store,
                created_at: cf.company.created_at || undefined,
                updated_at: cf.company.updated_at || undefined,
            }));
            this.loaded = true;
        } catch (e) {
            console.warn("Failed to load companies from SQLite:", e);
        }
    }

    getCompanyName(id: string | null | undefined, fallback?: string) {
        if (!id) return fallback ?? "Unknown";
        return this.companies.find((c) => c.id === id)?.name ?? fallback ?? "Unknown";
    }

    addCompany(input: Omit<Company, "id">) {
        this.load();
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        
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
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        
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
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        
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

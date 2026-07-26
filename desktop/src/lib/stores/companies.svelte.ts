export interface Company {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    description?: string;
    status?: "active" | "inactive";
    pic?: string;
    logo?: string;
    is_store?: boolean;
}

class CompaniesState {
    companies = $state<Company[]>([
        { id: "COM-001", name: "PT. Wijaya Karya (Persero) Tbk" },
        { id: "COM-002", name: "PT. Solusi Teknologi Nusantara" },
        { id: "COM-003", name: "CV. Bangun Cipta Pratama" }
    ]);

    constructor() {
        if (typeof window === "undefined") return;
        const raw = localStorage.getItem("companies_state");
        if (!raw) return;
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                this.companies = parsed.filter((c) => c && typeof c.id === "string" && typeof c.name === "string");
            }
        } catch {}
    }

    private save() {
        if (typeof window === "undefined") return;
        localStorage.setItem("companies_state", JSON.stringify(this.companies));
    }

    getCompanyName(id: string | null | undefined, fallback?: string) {
        if (!id) return fallback ?? "Unknown";
        return this.companies.find((c) => c.id === id)?.name ?? fallback ?? "Unknown";
    }

    addCompany(input: Omit<Company, "id">) {
        const nextNum = this.companies
            .map((c) => Number(String(c.id).replace(/\D/g, "")))
            .filter((n) => Number.isFinite(n))
            .reduce((a, b) => Math.max(a, b), 0) + 1;
        const id = `COM-${String(nextNum).padStart(3, "0")}`;
        const company: Company = { id, ...input };
        this.companies = [company, ...this.companies];
        this.save();
        this.syncToBackend("create", company);
        return company;
    }

    updateCompany(id: string, patch: Partial<Omit<Company, "id">>) {
        const idx = this.companies.findIndex((c) => c.id === id);
        if (idx === -1) return;
        this.companies[idx] = { ...this.companies[idx], ...patch };
        this.companies = [...this.companies];
        this.save();
        this.syncToBackend("update", { id, ...patch });
    }

    deleteCompany(id: string) {
        this.companies = this.companies.filter((c) => c.id !== id);
        this.save();
        this.syncToBackend("delete", { id });
    }

    private syncToBackend(action: string, data: object) {
        import("../../shared/utils/sync.util").then(({ enqueueAndSync }) => {
            enqueueAndSync("company", action, data, "").catch(() => {});
        });
    }
}

export const companiesState = new CompaniesState();

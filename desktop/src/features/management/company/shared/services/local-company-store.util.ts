import type { Company, CreateCompanyInput, UpdateCompanyInput } from "@features/management/company/shared/types/company.type";

/**
 * Browser fallback for company persistence.
 *
 * In the Tauri desktop shell, company data lives in local SQLite via
 * `invoke("create_company")` etc. When the app runs in a plain browser (e.g.
 * `pnpm dev` opened in a normal browser), no Tauri IPC exists and every
 * `invoke` call throws — which used to surface as the blanket error
 * "Gagal menyimpan perusahaan ke penyimpanan lokal."
 *
 * This module mirrors the Rust shapes (`CompanyFull` = { company, locations,
 * contacts }) exactly, keyed on snake_case columns, and stores them under a
 * single reserved localStorage key. The desktop app never reads this key, and
 * the same `isTauriRuntime()` check routes the real service functions here
 * only when IPC is unavailable.
 */

export const STORE_KEY = "civly_local_companies";

/** True when running inside a real Tauri webview (`__TAURI_INTERNALS__`). */
export function isTauriRuntime(): boolean {
    return typeof window !== "undefined" && typeof (window as any).__TAURI_INTERNALS__ !== "undefined";
}

// ── Rust-shaped row types (snake_case mirrors of src-tauri models) ──────────

interface StoredContact {
    id: string;
    type: "Email" | "Phone" | "Fax";
    value: string;
    encrypt: boolean;
    censored: boolean;
    created_at?: string;
}

interface StoredLocation {
    id: string;
    company_id: string;
    country_code?: string;
    state_province?: string;
    city?: string;
    postal_code?: string;
    address_line1?: string;
    address_line2?: string;
}

interface StoredCompany {
    id: string;
    name: string;
    description: string;
    pic: string;
    status: string;
    logo: string;
    code: string;
    full_address: string;
    website: string;
    industry: string;
    city: string;
    country: string;
    tax_id: string;
    province: string;
    postal_code: string;
    legal_entity: string;
    founded_year: number | null;
    employees_count: number | null;
    is_store: number;
    created_at: string;
    updated_at: string;
}

export interface StoredCompanyFull {
    company: StoredCompany;
    locations: StoredLocation[];
    contacts: StoredContact[];
}

/** Read the whole table. Never throws — a missing/corrupt entry reads as []. */
function readAll(): StoredCompanyFull[] {
    try {
        const raw = localStorage.getItem(STORE_KEY);
        return raw ? (JSON.parse(raw) as StoredCompanyFull[]) : [];
    } catch {
        return [];
    }
}

function writeAll(rows: StoredCompanyFull[]): void {
    localStorage.setItem(STORE_KEY, JSON.stringify(rows));
}

function now(): string {
    return new Date().toISOString();
}

function blankCompany(partial: Partial<StoredCompany>): StoredCompany {
    return {
        id: "",
        name: "",
        description: "",
        pic: "",
        status: "active",
        logo: "",
        code: "",
        full_address: "",
        website: "",
        industry: "",
        city: "",
        country: "",
        tax_id: "",
        province: "",
        postal_code: "",
        legal_entity: "",
        founded_year: null,
        employees_count: null,
        is_store: 0,
        created_at: "",
        updated_at: "",
        ...partial,
    };
}

/** Build the Rust-shaped payload from a validated form input. */
export function toStoredFull(input: Partial<CreateCompanyInput & UpdateCompanyInput>): StoredCompanyFull {
    const id = crypto.randomUUID();
    const contacts: StoredContact[] = [];
    if (input.email) contacts.push({ id: crypto.randomUUID(), type: "Email", value: input.email, encrypt: false, censored: true, created_at: now() });
    if (input.phone) contacts.push({ id: crypto.randomUUID(), type: "Phone", value: input.phone, encrypt: false, censored: true, created_at: now() });
    if (input.fax) contacts.push({ id: crypto.randomUUID(), type: "Fax", value: input.fax, encrypt: false, censored: true, created_at: now() });
    const locations: StoredLocation[] = input.fullAddress
        ? [{ id: crypto.randomUUID(), company_id: id, address_line1: input.fullAddress }]
        : [];
    return {
        company: blankCompany({
            id,
            name: input.name ?? "",
            description: input.description ?? "",
            status: input.status ?? "active",
            logo: input.logo ?? "",
            code: input.code ?? "",
            full_address: input.fullAddress ?? "",
            website: input.website ?? "",
            industry: input.industry ?? "",
            city: input.city ?? "",
            country: input.country ?? "",
            tax_id: input.taxId ?? "",
            province: input.province ?? "",
            postal_code: input.postalCode ?? "",
            legal_entity: input.legalEntity ?? "",
            founded_year: input.foundedYear != null ? Number(input.foundedYear) : null,
            employees_count: input.employeesCount != null ? Number(input.employeesCount) : null,
            created_at: now(),
            updated_at: now(),
        }),
        locations,
        contacts,
    };
}

// ── CRUD surface ─────────────────────────────────────────────────────────────

/** Insert a row. Returns the stored full shape (mimics `create_company`). */
export function insertCompany(full: StoredCompanyFull): StoredCompanyFull {
    const rows = readAll();
    // Merge contact/company mutation-safe: ids are unique per insert.
    rows.push(full);
    writeAll(rows);
    return full;
}

/** Upsert by id (mimics `save_company_sync`). */
export function upsertCompany(full: StoredCompanyFull): void {
    const rows = readAll().filter((r) => r.company.id !== full.company.id);
    rows.push(full);
    writeAll(rows);
}

export function findCompany(id: string): StoredCompanyFull | null {
    return readAll().find((r) => r.company.id === id) ?? null;
}

export function listCompanies(): StoredCompanyFull[] {
    return readAll().sort((a, b) => a.company.name.localeCompare(b.company.name));
}

/** Apply a partial update, then return the resulting full shape. */
export function updateCompany(
    id: string,
    patch: Partial<CreateCompanyInput & UpdateCompanyInput>,
): StoredCompanyFull | null {
    const current = findCompany(id);
    if (!current) return null;

    // Scalar columns.
    const c = current.company;
    if (patch.name !== undefined) c.name = patch.name;
    if (patch.code !== undefined) c.code = patch.code ?? "";
    if (patch.status !== undefined) c.status = patch.status ?? "active";
    if (patch.logo !== undefined) c.logo = patch.logo ?? "";
    if (patch.industry !== undefined) c.industry = patch.industry ?? "";
    if (patch.city !== undefined) c.city = patch.city ?? "";
    if (patch.province !== undefined) c.province = patch.province ?? "";
    if (patch.country !== undefined) c.country = patch.country ?? "";
    if (patch.postalCode !== undefined) c.postal_code = patch.postalCode ?? "";
    if (patch.legalEntity !== undefined) c.legal_entity = patch.legalEntity ?? "";
    if (patch.website !== undefined) c.website = patch.website ?? "";
    if (patch.taxId !== undefined) c.tax_id = patch.taxId ?? "";
    if (patch.description !== undefined) c.description = patch.description ?? "";
    if (patch.foundedYear !== undefined) c.founded_year = patch.foundedYear != null ? Number(patch.foundedYear) : null;
    if (patch.employeesCount !== undefined) c.employees_count = patch.employeesCount != null ? Number(patch.employeesCount) : null;
    if (patch.fullAddress !== undefined) {
        c.full_address = patch.fullAddress ?? "";
        current.locations = patch.fullAddress
            ? [{ ...current.locations[0], company_id: id, address_line1: patch.fullAddress }]
            : [];
    }

    // Contacts: only the supplied values are rewritten; others stay.
    const touch = (type: StoredContact["type"], raw?: string) => {
        if (raw === undefined) return;
        const found = current.contacts.find((x) => x.type === type);
        if (found) found.value = raw;
        else if (raw) current.contacts.push({ id: crypto.randomUUID(), type, value: raw, encrypt: false, censored: true, created_at: now() });
    };
    touch("Email", patch.email);
    touch("Phone", patch.phone);
    touch("Fax", patch.fax);

    c.updated_at = now();
    upsertCompany(current);
    return current;
}

export function removeCompany(id: string): void {
    writeAll(readAll().filter((r) => r.company.id !== id));
}

/** Convert to the TS `Company` shape the UI consumes. */
export function mapStoredToCompany(full: StoredCompanyFull): Company {
    const c = full.company;
    const contact = (type: StoredContact["type"]) => {
        const found = full.contacts.find((x) => x.type === type);
        return found ? { id: found.id, censored: found.value, type } : null;
    };
    const loc = full.locations[0];
    return {
        id: c.id,
        name: c.name,
        code: c.code || undefined,
        fullAddress: loc ? [loc.address_line1, loc.city].filter(Boolean).join(", ") || undefined : undefined,
        email: contact("Email"),
        phone: contact("Phone"),
        fax: contact("Fax"),
        website: c.website || undefined,
        industry: c.industry || undefined,
        city: c.city || undefined,
        province: c.province || undefined,
        country: c.country || undefined,
        postalCode: c.postal_code || undefined,
        legalEntity: c.legal_entity || undefined,
        foundedYear: c.founded_year ?? undefined,
        employeesCount: c.employees_count ?? undefined,
        status: c.status || undefined,
        description: c.description || undefined,
        logo: c.logo || undefined,
        taxId: c.tax_id || undefined,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
    };
}

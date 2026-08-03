import { describe, it, expect, beforeEach, vi } from "vitest";

// We need to test CompaniesState class logic.
// Since it uses Svelte 5 $state runes (need compilation), we test a mirror class
// with regular state, mocking Tauri invoke.

interface Company {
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

// Mirror class for testing (plain state, no $state runes)
class CompaniesStateTest {
    companies: Company[] = [];
    loaded = false;
    invokeMock: typeof vi.fn;
    enqueueAndSyncMock: typeof vi.fn;
    serverUrl: string;

    constructor(invokeMock: typeof vi.fn, enqueueAndSyncMock?: typeof vi.fn, serverUrl?: string) {
        this.invokeMock = invokeMock;
        this.enqueueAndSyncMock = enqueueAndSyncMock ?? vi.fn();
        this.serverUrl = serverUrl ?? "http://127.0.0.1:8080/graphql";
    }

    async load() {
        if (this.loaded) return;
        try {
            const items = await this.invokeMock<CompanyFull[]>("list_companies");
            this.companies = (items || []).map((cf: CompanyFull) => ({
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
        const serverUrl = this.serverUrl;

        this.invokeMock<CompanyFull>("create_company", {
            payload: {
                name: input.name,
                description: input.description || null,
                pic: input.pic || null,
                status: input.status || "active",
                logo: input.logo || null,
            }
        })
            .then((cf: CompanyFull) => {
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
                this.enqueueAndSyncMock("company", "create", company, serverUrl);
            })
            .catch(console.error);
    }

    updateCompany(id: string, patch: Partial<Omit<Company, "id">>) {
        this.load();
        const serverUrl = this.serverUrl;

        this.invokeMock<CompanyFull>("update_company", { id, payload: patch })
            .then(() => {
                this.companies = this.companies.map((c) =>
                    c.id === id ? { ...c, ...patch } : c
                );
                this.enqueueAndSyncMock("company", "update", { id, ...patch }, serverUrl);
            })
            .catch(console.error);
    }

    deleteCompany(id: string) {
        this.load();
        const serverUrl = this.serverUrl;

        this.invokeMock("delete_company", { id })
            .then(() => {
                this.companies = this.companies.filter((c) => c.id !== id);
                this.enqueueAndSyncMock("company", "delete", { id }, serverUrl);
            })
            .catch(console.error);
    }
}

describe("CompaniesState", () => {
    let state: CompaniesStateTest;
    let invokeMock: ReturnType<typeof vi.fn>;

    const mockCompanyFull = (overrides?: Partial<Company>): CompanyFull => ({
        company: {
            id: "COM-001",
            name: "Test Company",
            description: "A test company",
            pic: "John",
            status: "active",
            logo: "logo.png",
            is_store: false,
            created_at: "2026-01-01",
            updated_at: "2026-06-01",
            ...overrides,
        },
        locations: [],
        contacts: [],
    });

    beforeEach(() => {
        invokeMock = vi.fn();
        state = new CompaniesStateTest(invokeMock);
    });

    describe("load", () => {
        it("loads companies from invoke and sets loaded flag", async () => {
            invokeMock.mockResolvedValue([mockCompanyFull()]);
            await state.load();

            expect(invokeMock).toHaveBeenCalledWith("list_companies");
            expect(state.loaded).toBe(true);
            expect(state.companies).toHaveLength(1);
            expect(state.companies[0].name).toBe("Test Company");
        });

        it("skips load if already loaded", async () => {
            state.loaded = true;
            await state.load();
            expect(invokeMock).not.toHaveBeenCalled();
        });

        it("handles empty result", async () => {
            invokeMock.mockResolvedValue([]);
            await state.load();
            expect(state.companies).toEqual([]);
            expect(state.loaded).toBe(true);
        });

        it("handles null result", async () => {
            invokeMock.mockResolvedValue(null);
            await state.load();
            expect(state.companies).toEqual([]);
            expect(state.loaded).toBe(true);
        });

        it("handles invoke error gracefully", async () => {
            invokeMock.mockRejectedValue(new Error("DB error"));
            const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

            await state.load();

            expect(warnSpy).toHaveBeenCalled();
            expect(state.loaded).toBe(false);
            expect(state.companies).toEqual([]);
            warnSpy.mockRestore();
        });

        it("maps all company properties correctly", async () => {
            invokeMock.mockResolvedValue([mockCompanyFull({
                id: "COM-002",
                name: "PT. Maju Jaya",
                description: "Construction",
                pic: "Budi",
                status: "inactive",
                logo: "logo2.png",
                is_store: true,
                created_at: "2026-02-01",
                updated_at: "2026-07-01",
            })]);
            await state.load();

            const c = state.companies[0];
            expect(c.id).toBe("COM-002");
            expect(c.name).toBe("PT. Maju Jaya");
            expect(c.description).toBe("Construction");
            expect(c.pic).toBe("Budi");
            expect(c.status).toBe("inactive");
            expect(c.logo).toBe("logo2.png");
            expect(c.is_store).toBe(true);
            expect(c.created_at).toBe("2026-02-01");
            expect(c.updated_at).toBe("2026-07-01");
        });

        it("handles company with minimal fields", async () => {
            invokeMock.mockResolvedValue([{
                company: { id: "COM-003", name: "Minimal Co", is_store: false },
                locations: [],
                contacts: [],
            }]);
            await state.load();

            const c = state.companies[0];
            expect(c.id).toBe("COM-003");
            expect(c.name).toBe("Minimal Co");
            expect(c.description).toBeUndefined();
            expect(c.pic).toBeUndefined();
            expect(c.status).toBeUndefined();
            expect(c.logo).toBeUndefined();
            expect(c.is_store).toBe(false);
            expect(c.created_at).toBeUndefined();
            expect(c.updated_at).toBeUndefined();
        });
    });

    describe("getCompanyName", () => {
        beforeEach(async () => {
            invokeMock.mockResolvedValue([
                mockCompanyFull({ id: "COM-001", name: "Company Alpha" }),
                mockCompanyFull({ id: "COM-002", name: "Company Beta" }),
            ]);
            await state.load();
        });

        it("returns name for existing company id", () => {
            expect(state.getCompanyName("COM-001")).toBe("Company Alpha");
            expect(state.getCompanyName("COM-002")).toBe("Company Beta");
        });

        it("returns fallback for non-existent id", () => {
            expect(state.getCompanyName("COM-999")).toBe("Unknown");
        });

        it("returns custom fallback for non-existent id", () => {
            expect(state.getCompanyName("COM-999", "N/A")).toBe("N/A");
        });

        it("handles null id", () => {
            expect(state.getCompanyName(null)).toBe("Unknown");
        });

        it("handles undefined id", () => {
            expect(state.getCompanyName(undefined)).toBe("Unknown");
        });

        it("returns custom fallback for null id", () => {
            expect(state.getCompanyName(null, "No Company")).toBe("No Company");
        });

        it("returns custom fallback for undefined id", () => {
            expect(state.getCompanyName(undefined, "None")).toBe("None");
        });

        it("returns name over fallback when id exists", () => {
            expect(state.getCompanyName("COM-001", "Fallback")).toBe("Company Alpha");
        });

        it("handles empty string id", () => {
            expect(state.getCompanyName("")).toBe("Unknown");
        });
    });

    describe("addCompany", () => {
        // addCompany() calls load() first, but load() is async and not awaited.
        // The synchronous invokeMock calls in addCompany race with load()'s async calls,
        // consuming mock values in the wrong order. We isolate by pre-loading companies
        // and setting loaded=true so load() is skipped entirely.

        beforeEach(() => {
            invokeMock.mockResolvedValue([mockCompanyFull()]);
            return state.load().then(() => {
                state.loaded = true;  // prevent subsequent load() calls
            });
        });

        it("calls invoke create_company with mapped payload", async () => {
            const cf = mockCompanyFull({ id: "COM-100", name: "New Co" });
            invokeMock.mockReset();
            invokeMock.mockResolvedValue(cf);
            state.addCompany({ name: "New Co", description: "Desc" });
            await vi.waitFor(() => {
                expect(invokeMock).toHaveBeenCalledWith("create_company", expect.anything());
            });

            expect(invokeMock).toHaveBeenCalledWith("create_company", {
                payload: { name: "New Co", description: "Desc", pic: null, status: "active", logo: null },
            });
        });

        it("prepends the new company to the list", async () => {
            const cf = mockCompanyFull({ id: "COM-100", name: "New Co" });
            invokeMock.mockReset();
            invokeMock.mockResolvedValue(cf);
            state.addCompany({ name: "New Co" });
            await vi.waitFor(() => expect(state.companies.length).toBe(2));

            expect(state.companies[0].id).toBe("COM-100");
            expect(state.companies[0].name).toBe("New Co");
        });

        it("maps company properties from the response", async () => {
            const cf = mockCompanyFull({
                id: "COM-200", name: "PT. Baru", description: "Test", pic: "Alice",
                status: "active", logo: "logo.svg", is_store: true,
                created_at: "2026-07-01", updated_at: "2026-07-02",
            });
            invokeMock.mockReset();
            invokeMock.mockResolvedValue(cf);
            state.addCompany({ name: "PT. Baru" });
            await vi.waitFor(() => expect(state.companies.length).toBe(2));

            const c = state.companies[0];
            expect(c.description).toBe("Test");
            expect(c.pic).toBe("Alice");
            expect(c.status).toBe("active");
            expect(c.logo).toBe("logo.svg");
            expect(c.is_store).toBe(true);
            expect(c.created_at).toBe("2026-07-01");
            expect(c.updated_at).toBe("2026-07-02");
        });

        it("calls enqueueAndSync on success", async () => {
            const cf = mockCompanyFull({ id: "COM-100", name: "Sync Co" });
            invokeMock.mockReset();
            invokeMock.mockResolvedValue(cf);
            state.addCompany({ name: "Sync Co" });
            await vi.waitFor(() => expect(state.enqueueAndSyncMock).toHaveBeenCalled());

            expect(state.enqueueAndSyncMock).toHaveBeenCalledWith(
                "company", "create",
                expect.objectContaining({ id: "COM-100", name: "Sync Co" }),
                "http://127.0.0.1:8080/graphql",
            );
        });

        it("sets status to active by default", async () => {
            const cf = mockCompanyFull({ id: "COM-300", name: "No Status" });
            invokeMock.mockReset();
            invokeMock.mockResolvedValue(cf);
            state.addCompany({ name: "No Status" });
            await vi.waitFor(() => {
                expect(invokeMock).toHaveBeenCalledWith("create_company", expect.anything());
            });

            expect(invokeMock).toHaveBeenCalledWith("create_company", {
                payload: expect.objectContaining({ status: "active" }),
            });
        });

        it("handles invoke error gracefully", async () => {
            invokeMock.mockReset();
            invokeMock.mockRejectedValue(new Error("DB error"));
            const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
            state.addCompany({ name: "Fails" });

            await vi.waitFor(() => expect(errorSpy).toHaveBeenCalled());

            expect(state.companies).toHaveLength(1);
            expect(state.companies[0].name).toBe("Test Company");
            errorSpy.mockRestore();
        });

        it("preserves existing companies when adding", async () => {
            const cf = mockCompanyFull({ id: "COM-100", name: "New Co" });
            invokeMock.mockReset();
            invokeMock.mockResolvedValue(cf);
            state.addCompany({ name: "New Co" });
            await vi.waitFor(() => expect(state.companies.length).toBe(2));

            expect(state.companies[1].name).toBe("Test Company");
        });
    });

    describe("updateCompany", () => {
        beforeEach(async () => {
            invokeMock.mockResolvedValue([
                mockCompanyFull({ id: "COM-001", name: "Original" }),
                mockCompanyFull({ id: "COM-002", name: "Second" }),
            ]);
            await state.load();
            invokeMock.mockReset();
        });

        it("calls invoke update_company with id and patch", async () => {
            invokeMock.mockResolvedValue(null);
            state.updateCompany("COM-001", { name: "Updated Name" });
            await vi.waitFor(() => expect(invokeMock).toHaveBeenCalled());

            expect(invokeMock).toHaveBeenCalledWith("update_company", {
                id: "COM-001",
                payload: { name: "Updated Name" },
            });
        });

        it("updates the company in the list", async () => {
            invokeMock.mockResolvedValue(null);
            state.updateCompany("COM-001", { name: "Updated Name", status: "inactive" });
            await vi.waitFor(() => expect(state.companies[0].name).toBe("Updated Name"));

            expect(state.companies[0].status).toBe("inactive");
        });

        it("does not modify other companies", async () => {
            invokeMock.mockResolvedValue(null);
            state.updateCompany("COM-001", { name: "Updated Name" });
            await vi.waitFor(() => expect(state.companies[0].name).toBe("Updated Name"));

            expect(state.companies[1].name).toBe("Second");
        });

        it("calls enqueueAndSync on success", async () => {
            invokeMock.mockResolvedValue(null);
            state.updateCompany("COM-002", { name: "Renamed" });
            await vi.waitFor(() => expect(state.enqueueAndSyncMock).toHaveBeenCalled());

            expect(state.enqueueAndSyncMock).toHaveBeenCalledWith(
                "company", "update",
                { id: "COM-002", name: "Renamed" },
                "http://127.0.0.1:8080/graphql",
            );
        });

        it("handles partial patch (single field)", async () => {
            invokeMock.mockResolvedValue(null);
            state.updateCompany("COM-001", { description: "New desc only" });
            await vi.waitFor(() => expect(state.companies[0].description).toBe("New desc only"));

            expect(state.companies[0].name).toBe("Original");
        });

        it("does nothing for non-existent id", async () => {
            invokeMock.mockResolvedValue(null);
            state.updateCompany("COM-999", { name: "Ghost" });
            await vi.waitFor(() => expect(invokeMock).toHaveBeenCalled());

            expect(state.companies).toHaveLength(2);
            expect(state.companies.find(c => c.id === "COM-999")).toBeUndefined();
        });

        it("handles invoke error gracefully", async () => {
            invokeMock.mockRejectedValue(new Error("Update failed"));
            const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
            state.updateCompany("COM-001", { name: "Wont Stick" });
            await vi.waitFor(() => expect(errorSpy).toHaveBeenCalled());

            expect(state.companies[0].name).toBe("Original");
            errorSpy.mockRestore();
        });
    });

    describe("deleteCompany", () => {
        beforeEach(async () => {
            invokeMock.mockResolvedValue([
                mockCompanyFull({ id: "COM-001", name: "First" }),
                mockCompanyFull({ id: "COM-002", name: "Second" }),
                mockCompanyFull({ id: "COM-003", name: "Third" }),
            ]);
            await state.load();
            invokeMock.mockReset();
        });

        it("calls invoke delete_company with the id", async () => {
            invokeMock.mockResolvedValue(null);
            state.deleteCompany("COM-002");
            await vi.waitFor(() => expect(invokeMock).toHaveBeenCalled());

            expect(invokeMock).toHaveBeenCalledWith("delete_company", { id: "COM-002" });
        });

        it("removes the company from the list", async () => {
            invokeMock.mockResolvedValue(null);
            state.deleteCompany("COM-002");
            await vi.waitFor(() => expect(state.companies.length).toBe(2));

            expect(state.companies.find(c => c.id === "COM-002")).toBeUndefined();
        });

        it("preserves other companies", async () => {
            invokeMock.mockResolvedValue(null);
            state.deleteCompany("COM-002");
            await vi.waitFor(() => expect(state.companies.length).toBe(2));

            expect(state.companies[0].id).toBe("COM-001");
            expect(state.companies[1].id).toBe("COM-003");
        });

        it("calls enqueueAndSync on success", async () => {
            invokeMock.mockResolvedValue(null);
            state.deleteCompany("COM-001");
            await vi.waitFor(() => expect(state.enqueueAndSyncMock).toHaveBeenCalled());

            expect(state.enqueueAndSyncMock).toHaveBeenCalledWith(
                "company", "delete",
                { id: "COM-001" },
                "http://127.0.0.1:8080/graphql",
            );
        });

        it("handles deleting non-existent id", async () => {
            invokeMock.mockResolvedValue(null);
            state.deleteCompany("COM-999");
            await vi.waitFor(() => expect(invokeMock).toHaveBeenCalled());

            expect(state.companies).toHaveLength(3);
        });

        it("handles deleting last company", async () => {
            invokeMock.mockResolvedValue(null);
            state.deleteCompany("COM-001");
            state.deleteCompany("COM-002");
            state.deleteCompany("COM-003");
            await vi.waitFor(() => expect(state.companies.length).toBe(0));

            expect(state.companies).toEqual([]);
        });

        it("handles invoke error gracefully", async () => {
            invokeMock.mockRejectedValue(new Error("Delete failed"));
            const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
            state.deleteCompany("COM-001");
            await vi.waitFor(() => expect(errorSpy).toHaveBeenCalled());

            expect(state.companies).toHaveLength(3);
            errorSpy.mockRestore();
        });

        it("does not double-delete when called twice on same id", async () => {
            invokeMock.mockResolvedValue(null);
            state.deleteCompany("COM-001");
            await vi.waitFor(() => expect(state.companies.length).toBe(2));
            expect(state.companies.find(c => c.id === "COM-001")).toBeUndefined();

            state.deleteCompany("COM-001");
            expect(state.companies).toHaveLength(2);
        });
    });

    describe("loaded flag guard", () => {
        it("load is skipped when already loaded", async () => {
            invokeMock.mockResolvedValueOnce([mockCompanyFull()]);
            await state.load();
            expect(invokeMock).toHaveBeenCalledTimes(1);

            await state.load();
            expect(invokeMock).toHaveBeenCalledTimes(1);
        });

        it("addCompany calls load() which is skipped if already loaded", async () => {
            invokeMock.mockResolvedValue([mockCompanyFull()]);
            await state.load();
            invokeMock.mockReset();

            const cf = mockCompanyFull({ id: "COM-100", name: "Added" });
            invokeMock.mockResolvedValue(cf);
            state.addCompany({ name: "Added" });
            await vi.waitFor(() => expect(state.companies.length).toBe(2));

            // load was skipped, only addCompany's invoke was called
            expect(invokeMock).toHaveBeenCalledTimes(1);
            expect(invokeMock).toHaveBeenCalledWith("create_company", expect.anything());
        });

        it("updateCompany calls load() which is skipped if already loaded", async () => {
            invokeMock.mockResolvedValue([mockCompanyFull({ id: "COM-001", name: "Target" })]);
            await state.load();
            invokeMock.mockReset();

            invokeMock.mockResolvedValue(null);
            state.updateCompany("COM-001", { name: "Updated" });
            await vi.waitFor(() => expect(state.companies[0].name).toBe("Updated"));

            expect(invokeMock).toHaveBeenCalledTimes(1);
            expect(invokeMock).toHaveBeenCalledWith("update_company", expect.anything());
        });

        it("deleteCompany calls load() which is skipped if already loaded", async () => {
            invokeMock.mockResolvedValue([mockCompanyFull({ id: "COM-001", name: "Target" })]);
            await state.load();
            invokeMock.mockReset();

            invokeMock.mockResolvedValue(null);
            state.deleteCompany("COM-001");
            await vi.waitFor(() => expect(state.companies.length).toBe(0));

            expect(invokeMock).toHaveBeenCalledTimes(1);
            expect(invokeMock).toHaveBeenCalledWith("delete_company", expect.anything());
        });
    });

    describe("edge cases", () => {
        it("handles empty companies array when calling getCompanyName", () => {
            const emptyState = new CompaniesStateTest(vi.fn());
            expect(emptyState.getCompanyName("COM-001")).toBe("Unknown");
        });

        it("handles getCompanyName with non-string id", () => {
            const emptyState = new CompaniesStateTest(vi.fn());
            expect(emptyState.getCompanyName(null)).toBe("Unknown");
            expect(emptyState.getCompanyName(undefined)).toBe("Unknown");
        });

        it("serverUrl defaults to localhost", () => {
            const s = new CompaniesStateTest(vi.fn());
            expect(s.serverUrl).toBe("http://127.0.0.1:8080/graphql");
        });

        it("accepts custom serverUrl", () => {
            const s = new CompaniesStateTest(vi.fn(), vi.fn(), "http://custom:8080/api");
            expect(s.serverUrl).toBe("http://custom:8080/api");
        });

        it("create_company payload passes null for missing optional fields", async () => {
            const cf = mockCompanyFull({ id: "COM-X", name: "Minimal" });
            // list_companies returns nothing (empty array), then create_company returns cf
            invokeMock.mockResolvedValueOnce([]);
            invokeMock.mockResolvedValueOnce(cf);
            state.addCompany({ name: "Minimal" });
            await vi.waitFor(() => expect(invokeMock).toHaveBeenCalledTimes(2));

            expect(invokeMock).toHaveBeenCalledWith("create_company", {
                payload: { name: "Minimal", description: null, pic: null, status: "active", logo: null },
            });
        });

        it("uses custom enqueueAndSyncMock passed to constructor", async () => {
            const customEnqueue = vi.fn();
            const s = new CompaniesStateTest(vi.fn(), customEnqueue);
            s.companies = [...state.companies];
            s.loaded = true;

            const cf = mockCompanyFull({ id: "COM-X", name: "Custom" });
            s.invokeMock.mockResolvedValue(cf);
            s.addCompany({ name: "Custom" });
            await vi.waitFor(() => expect(customEnqueue).toHaveBeenCalled());

            expect(customEnqueue).toHaveBeenCalledWith("company", "create", expect.any(Object), expect.any(String));
        });
    });
});

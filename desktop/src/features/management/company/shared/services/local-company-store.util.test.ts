import { describe, it, expect, beforeEach } from "vitest";
import {
    insertCompany,
    upsertCompany,
    findCompany,
    listCompanies,
    updateCompany,
    removeCompany,
    toStoredFull,
    mapStoredToCompany,
    STORE_KEY,
} from "./local-company-store.util";

const full = (name: string, extra: Record<string, unknown> = {}) =>
    toStoredFull({ name, email: "bun@example.com", ...extra });

describe("local-company-store.util (browser fallback)", () => {
    beforeEach(() => localStorage.clear());

    it("inserts and reads back with identical Rust shapes", () => {
        const rows = insertCompany(full("Alpha"));
        expect(rows.contacts[0]).toMatchObject({ type: "Email", value: "bun@example.com" });
        expect(rows.company.name).toBe("Alpha");
        expect(rows.company.is_store).toBe(0);

        expect(findCompany(rows.company.id)?.company.name).toBe("Alpha");
    });

    it("lists alphabetically by name", () => {
        insertCompany(full("Bravo"));
        insertCompany(full("Alpha"));
        insertCompany(full("Charlie"));

        expect(listCompanies().map((r) => r.company.name)).toEqual(["Alpha", "Bravo", "Charlie"]);
    });

    it("update rewrittes scalars and reuses the contact row", () => {
        const rows = insertCompany(full("Before", { fullAddress: "Jl. Lama No 1", phone: "+62811" }));

        updateCompany(rows.company.id, {
            fullAddress: "Jl. Baru No 99",
            email: "baru@example.com",
            city: "Bandung",
        });

        const after = findCompany(rows.company.id)!;
        expect(after.company.full_address).toBe("Jl. Baru No 99");
        expect(after.company.city).toBe("Bandung");
        // Location reflects the new address.
        expect(after.locations[0].address_line1).toBe("Jl. Baru No 99");
        // Email updated in place (same row reused, value swapped).
        expect(after.contacts.filter((c) => c.type === "Email").map((c) => c.value)).toEqual([
            "baru@example.com",
        ]);
        // Untouched fields survive.
        expect(after.contacts.find((c) => c.type === "Phone")?.value).toBe("+62811");
        expect(after.company.name).toBe("Before");
    });

    it("update on an unknown id is a no-op, not a throw", () => {
        expect(updateCompany("nope", { name: "X" })).toBeNull();
    });

    it("remove deletes exactly one row", () => {
        const a = insertCompany(full("A"));
        const b = insertCompany(full("B"));
        removeCompany(a.company.id);

        expect(findCompany(a.company.id)).toBeNull();
        expect(findCompany(b.company.id)?.company.name).toBe("B");
    });

    it("upsert replaces the row with the same id", () => {
        const rows = insertCompany(full("One"));
        upsertCompany({ ...rows, company: { ...rows.company, name: "One (synced)" } });

        expect(listCompanies()).toHaveLength(1);
        expect(findCompany(rows.company.id)?.company.name).toBe("One (synced)");
    });

    it("corrupt storage reads as an empty list instead of throwing", () => {
        localStorage.setItem(STORE_KEY, "{{{not json");
        expect(listCompanies()).toEqual([]);
    });

    it("mapStoredToCompany exposes the fields the UI consumes", () => {
        const rows = insertCompany(
            toStoredFull({
                name: "Map Co",
                code: "MC-1",
                fullAddress: "Jl. Satu",
                foundedYear: 1999,
                employeesCount: 7,
                email: "bun@example.com",
            })
        );
        const c = mapStoredToCompany(rows);

        expect(c.name).toBe("Map Co");
        expect(c.code).toBe("MC-1");
        expect(c.email?.censored).toBe("bun@example.com");
        expect(c.foundedYear).toBe(1999);
        expect(c.employeesCount).toBe(7);
        expect(c.fullAddress).toBe("Jl. Satu");
    });
});

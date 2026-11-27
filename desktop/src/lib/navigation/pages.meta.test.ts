import { describe, it, expect } from "vitest";

import en from "../locales/en.json";
import id from "../locales/id.json";
import {
    GROUP_TITLE_KEYS,
    PAGES,
    pagesInGroup,
    resolvePage,
    type PageGroup,
} from "./pages.meta";

const GROUPS: PageGroup[] = ["general", "analytics", "administration", "utility"];
const LOCALES = { en, id } as Record<string, Record<string, string>>;

describe("navigation pages registry", () => {
    it("has unique ids and paths", () => {
        const ids = PAGES.map((p) => p.id);
        const paths = PAGES.flatMap((p) => [p.path, ...(p.aliases ?? [])]);
        expect(new Set(ids).size).toBe(ids.length);
        expect(new Set(paths).size).toBe(paths.length);
    });

    it("defines every group with a unique order", () => {
        for (const group of GROUPS) {
            const pages = pagesInGroup(group);
            expect(pages.length, `group ${group} should not be empty`).toBeGreaterThan(0);
            const orders = pages.map((p) => p.order);
            expect(new Set(orders).size).toBe(orders.length);
        }
    });

    it("has a titleKey present in every locale", () => {
        const keys = PAGES.map((p) => p.titleKey);
        for (const [name, dict] of Object.entries(LOCALES)) {
            for (const key of keys) {
                expect(dict[key], `${name}.json is missing ${key}`).toBeTruthy();
            }
        }
        for (const group of GROUPS) {
            const titleKey = GROUP_TITLE_KEYS[group];
            if (!titleKey) continue;
            for (const [name, dict] of Object.entries(LOCALES)) {
                expect(dict[titleKey], `${name}.json is missing ${titleKey}`).toBeTruthy();
            }
        }
    });

    it("resolves canonical paths and aliases", () => {
        expect(resolvePage("/")?.id).toBe("dashboard");
        expect(resolvePage("/companies")?.id).toBe("companies");
        expect(resolvePage("/assets")?.id).toBe("companies");
        expect(resolvePage("/settings")?.id).toBe("settings");
    });

    it("strips query strings", () => {
        expect(resolvePage("/companies?id=abc")?.id).toBe("companies");
        expect(resolvePage("/procurement?id=123&tab=details")?.id).toBe("procurement");
    });

    it("returns null for unknown paths", () => {
        expect(resolvePage("/nope")).toBeNull();
        expect(resolvePage("")).toBeNull();
        expect(resolvePage("/companies/")).toBeNull();
    });

    it("does not reintroduce removed features", () => {
        // The project feature was deleted from the app on purpose
        // (see tests/e2e/core/navigation.spec.ts). Never re-add it here.
        expect(resolvePage("/projects")).toBeNull();
        expect(resolvePage("/maintenance")).toBeNull();
    });

    it("keeps utility pages out of sidebar groups", () => {
        expect(pagesInGroup("general").map((p) => p.id)).toEqual([
            "dashboard",
            "companies",
            "files",
            "procurement",
        ]);
        expect(pagesInGroup("utility").map((p) => p.id)).toEqual([
            "notes",
            "events",
            "trash",
        ]);
    });
});

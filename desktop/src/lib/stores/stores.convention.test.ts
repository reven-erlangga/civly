import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Guardrail for the store conventions documented in `README.md`.
 * One folder per store: `lib/stores/<domain>/<domain>.svelte.ts` (+ co-located test).
 */
const ROOT = dirname(fileURLToPath(import.meta.url));

/** Legacy modules allowed to keep the `.store.ts` suffix (frozen list). */
const LEGACY_STORE_DIRS = ["file-lock"];

const KEBAB_CASE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const RUNES_EXPORT = /export const [a-z][A-Za-z0-9]*State = new [A-Z][A-Za-z0-9]*\(/;
const FACTORY_EXPORT = /export function create[A-Z][A-Za-z0-9]*Store\(/;

const entries = readdirSync(ROOT, { withFileTypes: true });
const storeDirs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
const rootModules = entries
    .filter(
        (entry) =>
            entry.isFile() &&
            entry.name.endsWith(".ts") &&
            !entry.name.endsWith(".test.ts"),
    )
    .map((entry) => entry.name);

function read(...segments: string[]): string {
    return readFileSync(`${ROOT}/${segments.join("/")}`, "utf8");
}

describe("lib/stores conventions", () => {
    it("keeps only the guardrail test at the root", () => {
        expect(storeDirs.length).toBeGreaterThan(0);
        expect(rootModules).toEqual([]);
    });

    it("uses kebab-case folder names", () => {
        for (const dir of storeDirs) {
            expect(dir, `${dir}/ must be kebab-case`).toMatch(KEBAB_CASE);
        }
    });

    it("keeps one state module but allows co-located helpers", () => {
        for (const dir of storeDirs) {
            const files = readdirSync(`${ROOT}/${dir}`).filter((file) => file.endsWith(".ts"));
            const runesModules = files.filter((file) => file.endsWith(".svelte.ts"));
            const legacyModules = files.filter((file) => file.endsWith(".store.ts"));

            expect(runesModules.length + legacyModules.length, `${dir}/ must contain one state module`).toBe(1);

            const canonical = `${dir}.svelte.ts`;
            const canonicalLegacy = `${dir}.store.ts`;
            const stateModule = runesModules[0] ?? legacyModules[0];
            expect([canonical, canonicalLegacy]).toContain(stateModule);
        }
    });

    it("freezes legacy svelte/store modules", () => {
        const legacy = storeDirs.filter((dir) =>
            readdirSync(`${ROOT}/${dir}`).some((file) => file.endsWith(".store.ts")),
        );
        expect(legacy.sort()).toEqual([...LEGACY_STORE_DIRS].sort());
    });

    it("keeps runes stores reactive with a State singleton or create*Store factory", () => {
        for (const dir of storeDirs) {
            const file = `${dir}/${dir}.svelte.ts`;
            let source: string;
            try {
                source = read(dir, `${dir}.svelte.ts`);
            } catch {
                continue; // legacy-only folder
            }
            expect(source, `${file} must use runes ($state)`).toContain("$state");
            expect(
                RUNES_EXPORT.test(source) || FACTORY_EXPORT.test(source),
                `${file} must export \`xxxState = new XxxState()\` or \`createXxxStore()\``,
            ).toBe(true);
            expect(
                source.includes('from "svelte/store"'),
                `${file} must not mix svelte/store with runes`,
            ).toBe(false);
        }
    });

    it("never reintroduces the plural `.stores` suffix", () => {
        for (const dir of storeDirs) {
            for (const file of readdirSync(`${ROOT}/${dir}`)) {
                expect(file, `${dir}/${file} must not use the plural .stores suffix`).not.toMatch(
                    /\.stores\.(svelte\.)?ts$/,
                );
            }
        }
    });

    it("names co-located tests after their state module", () => {
        for (const dir of storeDirs) {
            const tests = readdirSync(`${ROOT}/${dir}`).filter((file) => file.endsWith(".test.ts"));
            for (const test of tests) {
                expect([`${dir}.test.ts`, `${dir}.store.test.ts`]).toContain(test);
            }
        }
    });
});

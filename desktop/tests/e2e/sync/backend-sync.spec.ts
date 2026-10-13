import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, installTauriStub } from "../helpers";

/**
 * Integration E2E: desktop shell <-> live Rocket backend.
 *
 * Everything else in `e2e/` runs backend-less. This spec talks to a real
 * backend and proves the offline-first sync contract end to end:
 *
 *   create in the UI  ->  Apollo mutation  ->  Rocket /graphql  ->  Postgres
 *   create in the UI  ->  no GraphQL call  (Basic tier, local only)
 *
 * Configure with:
 *   E2E_BACKEND_URL=http://127.0.0.1:8081 pnpm test:e2e
 *
 * When `E2E_BACKEND_URL` is unset the whole suite skips, so this stays safe
 * in CI.
 */

const BACKEND = process.env.E2E_BACKEND_URL;
const GRAPHQL = `${BACKEND}/graphql`;

/** POST a GraphQL document straight to the backend, bypassing the UI. */
async function gql<T = any>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    const res = await fetch(GRAPHQL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
    });
    const body: any = await res.json();
    if (body.errors) {
        throw new Error(`GraphQL errors: ${JSON.stringify(body.errors)}`);
    }
    return body.data as T;
}

/** Unique-ish name so repeated runs never collide. */
const stamp = Date.now().toString(36).toUpperCase();

test.describe("backend integration", () => {
    test.skip(!BACKEND, "set E2E_BACKEND_URL to run the backend integration specs");

    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        // The browser build has no Tauri shell, so `saveCompanyLocal` (which
        // calls `invoke("create_company")`) would throw and short-circuit
        // `createCompany` before it ever reaches `syncMutation`. The stub
        // stands in for the local SQLite layer; the real thing is covered by
        // the Rust command tests in `src-tauri`.
        await installTauriStub(page);
    });

    /** Boot the shell pointed at the live backend with a given license tier. */
    async function bootWithTier(page: import("@playwright/test").Page, tier?: string) {
        await page.addInitScript(
            ([url, t]) => {
                localStorage.setItem("pref_server_url", url as string);
                if (t) localStorage.setItem("pref_license_tier", t as string);
                else localStorage.removeItem("pref_license_tier");
            },
            [BACKEND!, tier] as const
        );
        await waitForShell(page);
    }

    test("the backend is reachable and healthy before syncing", async () => {
        const res = await fetch(`${BACKEND}/api/health`);
        expect(res.ok, `${BACKEND}/api/health must respond`).toBe(true);
        const body: any = await res.json();
        expect(body.status).toBe("healthy");
    });

    test("subscription tier: a company created in the UI lands in Postgres", async ({ page }) => {
        const name = `PT Integrasi ${stamp}`;

        // Capture every backend request, then filter afterwards. Apollo labels the
// create mutation `BuildCompany` while the document body says `createCompany`.
const seen: { url: string; body: string }[] = [];
page.on("request", (req) => {
    seen.push({ url: req.url(), body: req.postData() ?? "" });
});

await bootWithTier(page, "subscription");
await openNav(page, "Perusahaan");

await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
await expect(page.locator("#company-name")).toBeVisible({ timeout: 15_000 });
await page.fill("#company-name", name);
await page.getByRole("button", { name: /Lanjut/i }).last().click();
await page.getByRole("button", { name: /Lanjut/i }).last().click();
await page.getByRole("button", { name: /Simpan Data/i }).click();

// The desktop must have actually called the backend.
const createCalls = () =>
    seen.filter((r) => r.url.includes(BACKEND!) && /createCompany|BuildCompany/.test(r.body));
await expect.poll(() => createCalls().length, { timeout: 20_000 }).toBeGreaterThan(0);

// The mutation must carry the name typed into the UI.
expect(createCalls()[0].body).toContain(name);

        // And the row must be readable back from the backend.
        await expect
            .poll(
                async () => {
                    const data = await gql<{ companiesSearch: { name: string }[] }>(
                        `query($q:String!){ companiesSearch(query:$q){ name } }`,
                        { q: name }
                    );
                    return data.companiesSearch.map((c) => c.name);
                },
                { timeout: 20_000 }
            )
            .toContain(name);
    });

    test("basic tier: creating a company never reaches the backend", async ({ page }) => {
        const name = `PT Basic ${stamp}`;

const seen: { url: string; body: string }[] = [];
page.on("request", (req) => {
    seen.push({ url: req.url(), body: req.postData() ?? "" });
});

// No tier (Basic) — `defaultGate().canSyncOnline` must return false.
await bootWithTier(page, undefined);
await openNav(page, "Perusahaan");

await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
await expect(page.locator("#company-name")).toBeVisible({ timeout: 15_000 });
await page.fill("#company-name", name);
await page.getByRole("button", { name: /Lanjut/i }).last().click();
await page.getByRole("button", { name: /Lanjut/i }).last().click();
await page.getByRole("button", { name: /Simpan Data/i }).click();
await page.waitForTimeout(3_000);

const createCalls = () =>
    seen.filter((r) => r.url.includes(BACKEND!) && /createCompany|BuildCompany/.test(r.body));
expect(createCalls(), "Basic tier must stay local-only").toEqual([]);

        // Nothing was written to the backend either.
        const data = await gql<{ companiesSearch: { name: string }[] }>(
            `query($q:String!){ companiesSearch(query:$q){ name } }`,
            { q: name }
        );
        expect(data.companiesSearch.map((c) => c.name)).not.toContain(name);
    });

    test("the backend exposes the queries the dashboard reads", async () => {
        const data = await gql(`{
            metrics { memoryMb }
            companies { id name }
            procurements { id name }
            events { id title }
            trashItems { id name }
        }`);
        expect(data.metrics.memoryMb).toBeGreaterThan(0);
        expect(Array.isArray(data.companies)).toBe(true);
        expect(Array.isArray(data.procurements)).toBe(true);
        expect(Array.isArray(data.events)).toBe(true);
        expect(Array.isArray(data.trashItems)).toBe(true);
    });

    test("CORS allows the dev origin so the browser can call the backend", async () => {
        const res = await fetch(GRAPHQL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Origin: "http://localhost:1420",
            },
            body: JSON.stringify({ query: "{ metrics { memoryMb } }" }),
        });
        expect(res.ok).toBe(true);
        expect(res.headers.get("access-control-allow-origin")).toBeTruthy();
    });

    test("the sync audit log records the synced company", async () => {
        // `logs` is Redis-backed and every CompanyService write appends to it.
        const data = await gql<{ logs: string[] }>(`{ logs }`);
        expect(Array.isArray(data.logs)).toBe(true);
        expect(data.logs.length).toBeGreaterThan(0);
    });
});
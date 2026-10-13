import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, installTauriStub } from "../helpers";

/**
 * E2E: online sync against a REAL running backend (Rocket + Postgres + Redis).
 *
 * Opt-in: every test skips itself when the backend is not reachable, so the
 * normal `pnpm test:e2e` run (no backend) stays green. To exercise these,
 * start the backend first (default http://localhost:8080) or set
 * E2E_BACKEND_URL.
 *
 * Proven here end-to-end:
 *  - subscription tier + server configured → create mutation reaches the
 *    backend (row visible via a direct GraphQL query),
 *  - the replayed queue item drains with the SAME Idempotency-Key and the
 *    backend dedup keeps exactly one row,
 *  - Basic tier never sends anything, even with the backend reachable.
 */

const BACKEND = process.env.E2E_BACKEND_URL || "http://127.0.0.1:8081";
let backendUp = false;

test.beforeAll(async ({ request }) => {
    try {
        const res = await request.post(`${BACKEND}/graphql`, {
            data: { query: "{ __typename }" },
        });
        backendUp = res.ok();
    } catch {
        backendUp = false;
    }
});

async function countCompanies(request: any, name: string): Promise<number> {
    const res = await request.post(`${BACKEND}/graphql`, {
        data: { query: "{ companies { name } }" },
    });
    const body = await res.json();
    return (body?.data?.companies ?? []).filter((c: any) => c.name === name).length;
}

async function createCompanyViaWizard(page: import("@playwright/test").Page, name: string) {
    await openNav(page, "Perusahaan");
    await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
    await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
    await page.fill("#company-name", name);
    await page.getByRole("button", { name: /Lanjut/i }).last().click();
    await page.getByRole("button", { name: /Lanjut/i }).last().click();
    await page.getByRole("button", { name: /Simpan Data/i }).click();
}

test.describe("online sync (needs running backend)", () => {
    test("subscription tier: create reaches backend, queue drains via dedup, no duplicate", async ({ page, request }) => {
        test.skip(!backendUp, "backend tidak hidup — start Rocket + Redis untuk spec ini");

        await prepareApp(page);
        await page.addInitScript((url) => {
            localStorage.setItem("pref_server_url", url as string);
            localStorage.setItem("pref_license_tier", "subscription");
        }, BACKEND);
        await installTauriStub(page);

        await waitForShell(page);
        const companyName = `PT Sync Online ${Date.now()}`;
        await createCompanyViaWizard(page, companyName);

        // The create mutation reached the real backend.
        await expect
            .poll(() => countCompanies(request, companyName), {
                timeout: 15_000,
                intervals: [1_000],
            })
            .toBe(1);

        // The queued replay (same Idempotency-Key) drains: backend dedup
        // returns the cached row, the item is marked synced, and there is
        // still exactly ONE row — the retry was safe.
        await page.evaluate(() => window.dispatchEvent(new Event("online")));
        await page.waitForFunction(() => {
            const q = JSON.parse(localStorage.getItem("e2e_queue") || "[]");
            return q.length > 0 && q.every((it: Record<string, unknown>) => it.status === "synced");
        }, undefined, { timeout: 15_000 });
        expect(await countCompanies(request, companyName)).toBe(1);
    });

    test("basic tier: nothing is sent even with the backend reachable", async ({ page, request }) => {
        test.skip(!backendUp, "backend tidak hidup — start Rocket + Redis untuk spec ini");

        await prepareApp(page);
        await page.addInitScript((url) => {
            localStorage.setItem("pref_server_url", url as string);
            // No pref_license_tier → gate treats it as Basic (local-only).
        }, BACKEND);
        await installTauriStub(page);

        await waitForShell(page);
        const basicName = `PT Basic Lokal ${Date.now()}`;
        await createCompanyViaWizard(page, basicName);

        // Local stub saved it; queue holds it pending; backend stays silent.
        await page.waitForFunction(() => {
            const q = JSON.parse(localStorage.getItem("e2e_queue") || "[]");
            return q.some(
                (it: Record<string, unknown>) =>
                    it.entity_type === "company" && it.action === "create",
            );
        }, undefined, { timeout: 10_000 });
        await page.waitForTimeout(2_000);
        expect(await countCompanies(request, basicName)).toBe(0);
    });
});

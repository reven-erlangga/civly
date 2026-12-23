import { test, expect, type Page } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "./helpers";

const BACKEND = process.env.PHP_BACKEND_URL || "http://127.0.0.1:8090";

/**
 * E2E: desktop (browser build) ↔ backend PHP betulan.
 *
 * tier=subscription + serverUrl diisi → create company harus sync
 * ke PHP (GraphQL), lalu terbukti ada lewat query langsung ke backend.
 */
async function openCreateWizard(page: Page) {
    await openNav(page, "Perusahaan");
    await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
    await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
}

test.describe("desktop ↔ PHP backend", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await page.addInitScript((backend: string) => {
            localStorage.setItem("pref_wizard_done", "1");
            localStorage.setItem("pref_language", "id");
            localStorage.setItem("pref_license_tier", "subscription");
            localStorage.setItem("pref_server_url", backend);
            if (!localStorage.getItem("civly_local_companies_cleared_php")) {
                localStorage.removeItem("civly_local_companies");
                localStorage.setItem("civly_local_companies_cleared_php", "1");
            }
        }, BACKEND);
        await waitForShell(page);
    });

    test("create company di desktop muncul di backend PHP", async ({ page, request }) => {
        test.setTimeout(120_000);
        const name = `PT E2E PHP ${Date.now()}`;

        // backend hidup?
        const health = await request.get(`${BACKEND}/api/health`);
        expect(health.ok()).toBe(true);

        await openCreateWizard(page);
        await page.locator("#company-name").fill(name);
        await page.locator("#company-code").fill("E2E-PHP");
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await page.waitForTimeout(300);
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await page.waitForTimeout(300);
        const save = page.getByRole("button", { name: /Simpan Data/i }).last();
        await expect(save).toBeEnabled({ timeout: 8_000 });
        await save.click();

        // tampil di list desktop…
        await expect(page.locator(".app-shell")).toContainText(/e2e php/i, { timeout: 15_000 });

        // …dan tersinkron ke backend PHP (query langsung, bypass UI).
        await expect(async () => {
            const res = await request.post(`${BACKEND}/graphql`, {
                headers: { "Content-Type": "application/json" },
                data: { query: `{ companiesSearch(query: "E2E PHP") { id name code } }` },
            });
            expect(res.ok()).toBe(true);
            const json = await res.json();
            const names: string[] = (json.data?.companiesSearch ?? []).map((c: any) => c.name);
            expect(names).toContain(name);

            // cleanup: hapus via backend agar DB dev tetap bersih
            const hit = (json.data?.companiesSearch ?? []).find((c: any) => c.name === name);
            if (hit) {
                await request.post(`${BACKEND}/graphql`, {
                    headers: { "Content-Type": "application/json" },
                    data: { query: `mutation($id: UUID!) { deleteCompany(id: $id) }`, variables: { id: hit.id } },
                });
            }
        }).toPass({ timeout: 20_000 });
    });
});

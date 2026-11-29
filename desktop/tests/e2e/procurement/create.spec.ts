import { test, expect, type Page } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * E2E: Procurement create on the BROWSER build.
 *
 * No Tauri shell here, so persistence goes through the localStorage fallback
 * (`local-procurement-store.util.ts`). Regression guard for the error
 * "Gagal menyimpan pengadaan ke penyimpanan lokal: Cannot read properties of
 * undefined (reading 'invoke')" — `invoke` must never be reached in a browser.
 */

async function openCreateWizard(page: Page) {
    await openNav(page, "Pengadaan");
    await page.getByRole("button", { name: /Buat Pengadaan/i }).first().click();
    await expect(page.locator("#proj-name")).toBeVisible({ timeout: 10_000 });
}

test.describe("procurement create (browser build)", () => {
    let errors: string[];

    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        // Clear the local table ONCE: a plain addInitScript would re-run on
        // reload and erase the row the test just created.
        await page.addInitScript(() => {
            if (!localStorage.getItem("civly_local_procurements_cleared_e2e")) {
                localStorage.removeItem("civly_local_procurements");
                localStorage.setItem("civly_local_procurements_cleared_e2e", "1");
            }
        });
        errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        await waitForShell(page);
    });

    test.afterEach(() => {
        expect(errors, "no uncaught page errors during create").toEqual([]);
    });

    test("saves to the local store, opens the detail, and survives reload", async ({ page }) => {
        test.setTimeout(90_000);

        await openCreateWizard(page);

        // Step 0 — nama pengadaan
        await page.locator("#proj-name").fill("Jembatan E2E");
        await page.getByRole("button", { name: /Lanjut/i }).last().click();

        // Step 1 — anggaran
        await expect(page.locator("#proj-budget")).toBeVisible({ timeout: 8_000 });
        await page.locator("#proj-budget").fill("150000000");
        await page.getByRole("button", { name: /Lanjut/i }).last().click();

        // Step 2 — pejabat pengadaan
        await expect(page.locator("#off-name")).toBeVisible({ timeout: 8_000 });
        await page.locator("#off-name").fill("Ir. Budi E2E");
        await page.locator("#off-title").fill("Site Manager");
        await page.getByRole("button", { name: /Simpan Data/i }).last().click();

        // Created and opened as a tab.
        await expect(page.getByText(/Jembatan E2E/).first()).toBeVisible({ timeout: 10_000 });

        // Persisted by the browser fallback (not SQLite).
        const stored = await page.evaluate(() =>
            localStorage.getItem("civly_local_procurements"),
        );
        expect(stored ?? "").toContain("Jembatan E2E");

        // Still there after a full reload.
        await page.reload();
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 30_000 });
        await openNav(page, "Pengadaan");
        await expect(page.getByText(/Jembatan E2E/).first()).toBeVisible({ timeout: 10_000 });
    });
});

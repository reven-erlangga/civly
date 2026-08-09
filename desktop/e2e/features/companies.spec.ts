import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: Company (Perusahaan) management.
 *
 * Covers the company list view and the create-company wizard modal. These run
 * offline-first, so they verify the UI shell and empty-state behavior rather
 * than backend persistence.
 */

test.describe("company management", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNav(page, "Perusahaan");
    });

    test("renders the company page with an empty state", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("perusahaan");
        expect(text).toMatch(/belum ada data|tidak ada data|no data/i);
    });

    test("opens the create-company wizard modal", async ({ page }) => {
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        const modal = page.locator(".modal, [class*='modal']").last();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        // First wizard step has a required company name field.
        await expect(page.locator("#company-name")).toHaveAttribute("placeholder", /Nusantara/);
    });

    test("wizard disables the next button until a company name is entered", async ({ page }) => {
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        // With an empty name the Lanjut button is disabled and the step does not advance.
        const lanjut = page.getByRole("button", { name: /Lanjut/i }).last();
        await expect(lanjut).toBeDisabled();
        await expect(page.locator("#company-email")).not.toBeVisible();
        // After entering a name, the button becomes enabled.
        await page.fill("#company-name", "PT Test Karya");
        await expect(lanjut).toBeEnabled();
    });

    test("wizard advances to contact step when a valid name is entered", async ({ page }) => {
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        await page.fill("#company-name", "PT Test Karya");
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await expect(page.locator("#company-email")).toBeVisible();
        await expect(page.locator("#company-phone")).toBeVisible();
    });

    test("company page exposes a working search input", async ({ page }) => {
        // Scope to the company tab to avoid the readonly navbar search box.
        const search = page.locator(".tab-instance").last().locator("input[placeholder*='perusahaan' i]").first();
        await expect(search).toBeVisible();
        await search.fill("abc");
        await expect(search).toHaveValue("abc");
    });
});

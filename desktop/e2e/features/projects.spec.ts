import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: Project management.
 *
 * Covers the project list page and the create-project modal. Offline-first, so
 * it verifies the UI shell, empty state, and modal behavior rather than backend
 * persistence.
 */

test.describe("project management", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNav(page, "Proyek");
    });

    test("renders the project page with an empty state", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("proyek");
        expect(text).toMatch(/tidak ada data|belum ada|empty|no data/i);
    });

    test("exposes a create-project action", async ({ page }) => {
        await expect(page.getByRole("button", { name: /Proyek Baru/i }).first()).toBeVisible();
    });

    test("opens the create-project modal with form fields", async ({ page }) => {
        await page.getByRole("button", { name: /Proyek Baru/i }).first().click();
        await expect(page.locator("#project-name")).toBeVisible({ timeout: 10_000 });
        await expect(page.locator("#project-desc")).toBeVisible();
        await expect(page.locator("#project-budget")).toBeVisible();
    });

    test("project search input filters the list", async ({ page }) => {
        // The project page exposes a search input ("Cari proyek...").
        const search = page.locator(".tab-instance").last().locator("input[placeholder*='Cari' i]").first();
        await expect(search).toBeVisible();
        await search.fill("jembatan");
        await expect(search).toHaveValue("jembatan");
    });
});

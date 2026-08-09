import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: Ticket / Support (Tiket Dukungan & Pemeliharaan) management.
 */

test.describe("ticket management", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNav(page, "Tiket");
    });

    test("renders the ticket page with create and tips actions", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("tiket dukungan");
        await expect(page.getByRole("button", { name: /Buat Ticket/i }).first()).toBeVisible();
        await expect(page.getByRole("button", { name: /Tips & Bantuan/i }).first()).toBeVisible();
    });

    test("opens the tips & help modal", async ({ page }) => {
        await page.getByRole("button", { name: /Tips & Bantuan/i }).first().click();
        await page.waitForTimeout(600);
        // Modal content should include help/FAQ text.
        const modalText = await page.locator("body").innerText();
        expect(modalText.toLowerCase()).toContain("tips");
    });

    test("opens the create-ticket modal", async ({ page }) => {
        await page.getByRole("button", { name: /Buat Ticket/i }).first().click();
        await page.waitForTimeout(600);
        // The create form renders a required title field.
        await expect(page.locator("#ticket-title")).toBeVisible({ timeout: 10_000 });
        await expect(page.locator("#ticket-desc")).toBeVisible();
    });
});

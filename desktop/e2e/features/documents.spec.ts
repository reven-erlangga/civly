import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: Documents (Dokumen) explorer.
 *
 * Offline, the document explorer should render an empty state with a call to
 * action that opens the Procurement page.
 */

test.describe("documents explorer", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNav(page, "Dokumen");
    });

    test("renders the documents page heading", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("dokumen");
    });

    test("shows an empty state when there are no documents", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toMatch(/belum ada dokumen|empty|no document/i);
    });

    test("offers a call-to-action to open the procurement page", async ({ page }) => {
        await expect(page.getByRole("button", { name: /Buka Halaman Pengadaan/i }).first()).toBeVisible();
    });
});

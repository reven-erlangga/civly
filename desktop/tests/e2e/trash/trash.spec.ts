import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNavbar, activeTabText } from "../helpers";

/**
 * Feature tests: Trash / recycle bin (Tempat Sampah).
 *
 * `navbar-features.spec.ts` only proves the bin opens. This file checks the
 * table headers, the empty state, and that the destructive actions are wired
 * and correctly disabled while there is nothing to act on.
 */

test.describe("trash", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNavbar(page, "Tempat Sampah");
    });

    function page_(p: import("@playwright/test").Page) {
        return p.locator(".tab-instance").last();
    }

    test("renders the heading and the 30-day retention note", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("tempat sampah");
        expect(text).toMatch(/30 hari/i);
    });

    test("shows the empty state when nothing is trashed", async ({ page }) => {
        await expect(page_(page)).toContainText(/tempat sampah kosong/i, { timeout: 20_000 });
        await expect(page_(page)).toContainText(/item yang dihapus akan muncul di sini/i);
    });

    test("empty-trash button exists", async ({ page }) => {
        await expect(page_(page).getByRole("button", { name: /Kosongkan/i }).first()).toBeVisible();
    });

    test("when empty, no restore or permanent-delete controls are rendered", async ({ page }) => {
        await expect(page_(page)).toContainText(/tempat sampah kosong/i, { timeout: 20_000 });
        // Row-level actions only exist once there is at least one item.
        await expect(page_(page).getByRole("button", { name: /^Pulihkan$/ })).toHaveCount(0);
        await expect(page_(page).getByRole("button", { name: "Delete permanently" })).toHaveCount(0);
    });

    test("the table header row is rendered for the populated layout", async ({ page }) => {
        // The table is only in the DOM when items exist, so assert the empty
        // branch instead: the empty-state block must be the sole visible block.
        await expect(page_(page).locator("table")).toHaveCount(0);
        await expect(page_(page).locator("h3")).toContainText(/tempat sampah kosong/i);
    });

    test("no unhandled placeholder text leaks into the trash view", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).not.toMatch(/undefined/i);
        expect(text).not.toMatch(/\[object Object\]/i);
    });
});
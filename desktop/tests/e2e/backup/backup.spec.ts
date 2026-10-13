import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: Backup & Restore (Cadangan & Pulihkan).
 *
 * `navigation.spec.ts` only proves the tab opens. This file checks the page
 * renders its stat cards, the snapshot history table, the search box, and the
 * refresh control. Snapshot creation itself needs a reachable backend, so the
 * offline-first contract (render + stay interactive) is what gets asserted.
 */

test.describe("backup & restore", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNav(page, "Cadangan & Pulihkan");
    });

    function page_(p: import("@playwright/test").Page) {
        return p.locator(".tab-instance").last();
    }

    test("renders the heading and the snapshot-management description", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("cadangan");
        expect(text).toMatch(/pulihkan|snapshot/i);
        await expect(page.getByRole("heading", { name: /Cadangan/i }).first()).toBeVisible();
    });

    test("shows the three summary stat cards", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toMatch(/total snapshot/i);
        expect(text).toMatch(/penyimpanan terpakai/i);
        expect(text).toMatch(/cadangan otomatis|automatic/i);
    });

    test("snapshot history section is present", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toMatch(/riwayat snapshot/i);
    });

    test("empty state renders when no snapshots exist", async ({ page }) => {
        // E2E runs backend-less, so the list must resolve to an empty state
        // rather than an endless spinner or a crash.
        await expect(page_(page)).toContainText(/tidak ada cadangan|belum ada backup/i, {
            timeout: 20_000,
        });
    });

    test("the snapshot search box accepts input", async ({ page }) => {
        const search = page_(page).locator("input[type='search'], input[type='text']").first();
        await expect(search).toBeVisible();
        await search.fill("snapshot-xyz");
        await expect(search).toHaveValue("snapshot-xyz");
    });

    test("refresh control is clickable and keeps the page alive", async ({ page }) => {
        const refresh = page.getByTitle(/Segarkan/i).first();
        await expect(refresh).toBeVisible();
        await refresh.click();
        // The page must settle back to its normal state, not a loading hang.
        await expect(page.locator(".app-shell").first()).toBeVisible();
        await expect(page_(page)).toContainText(/cadangan/i, { timeout: 20_000 });
    });

    test("create-snapshot action is present", async ({ page }) => {
        await expect(
            page_(page).getByRole("button", { name: /Buat Snapshot|Buat Cadangan/i }).first()
        ).toBeVisible();
    });
});
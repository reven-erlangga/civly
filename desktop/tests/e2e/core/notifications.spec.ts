import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell } from "../helpers";

/**
 * Feature tests: Notifications panel (Notifikasi), opened from the navbar bell.
 *
 * No other spec touches this panel. It is a right-side overlay fed by
 * `notificationsState`, so these tests cover the panel toggling, the empty
 * state, and that the panel is dismissable.
 */

test.describe("notifications panel", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
    });

    /** The right-hand overlay (`<aside>`) that hosts the notifications list. */
    function panel(p: import("@playwright/test").Page) {
        return p.locator("aside").last();
    }

    function bell(p: import("@playwright/test").Page) {
        return p.locator("button[title='Notifikasi']").first();
    }

    test("the navbar exposes a notifications bell", async ({ page }) => {
        await expect(bell(page)).toBeVisible();
    });

    test("clicking the bell opens the panel with its heading", async ({ page }) => {
        await bell(page).click();
        await expect(panel(page).getByRole("heading", { name: /Notifikasi/i }).first()).toBeVisible({
            timeout: 15_000,
        });
        await expect(panel(page)).toContainText(/pesan dan peringatan sistem/i);
    });

    test("the panel shows the empty state when there are no notifications", async ({ page }) => {
        await bell(page).click();
        await expect(panel(page)).toContainText(/tidak ada notifikasi baru/i, { timeout: 15_000 });
    });

    test("clear-all control is absent while the list is empty", async ({ page }) => {
        await bell(page).click();
        await expect(panel(page)).toContainText(/tidak ada notifikasi baru/i, { timeout: 15_000 });
        // The per-list action bar only renders when there is at least one item.
        await expect(panel(page).getByRole("button", { name: /Clear all/i })).toHaveCount(0);
        await expect(panel(page).getByRole("button", { name: /Mark all read/i })).toHaveCount(0);
    });

    test("the panel has a close control", async ({ page }) => {
        await bell(page).click();
        const close = panel(page).getByRole("button", { name: /Tutup panel/i }).first();
        await expect(close).toBeVisible({ timeout: 15_000 });
    });

    test("closing the panel hides the notifications list", async ({ page }) => {
        await bell(page).click();
        await expect(panel(page)).toContainText(/tidak ada notifikasi baru/i, { timeout: 15_000 });

        await panel(page).getByRole("button", { name: /Tutup panel/i }).first().click();
        await expect(page.locator("body")).not.toContainText(/tidak ada notifikasi baru/i, {
            timeout: 15_000,
        });
    });

    test("the panel does not leak placeholder text", async ({ page }) => {
        await bell(page).click();
        await expect(panel(page)).toContainText(/tidak ada notifikasi baru/i, { timeout: 15_000 });
        const body = await page.locator("body").innerText();
        expect(body).not.toMatch(/undefined/i);
        expect(body).not.toMatch(/\[object Object\]/i);
    });
});
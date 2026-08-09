import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNavbar } from "../helpers";

/**
 * Feature tests: Event Management (Kalender Acara).
 *
 * The calendar is opened from the top navbar. It supports month / week / day
 * views and should always render an interactive month grid.
 */

test.describe("event calendar", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNavbar(page, "Kalender Acara");
    });

    test("renders the calendar shell and month grid", async ({ page }) => {
        await expect(page.locator(".calendar-shell").first()).toBeVisible({ timeout: 15_000 });
        // Month grid should render day cells.
        const dayCells = page.locator("[class*='day']").filter({ visible: true });
        expect(await dayCells.count()).toBeGreaterThan(20);
    });

    test("shows the current month title", async ({ page }) => {
        await expect(page.locator(".calendar-shell").first()).toBeVisible({ timeout: 15_000 });
        // The header shows e.g. "August 2026".
        const now = new Date();
        const month = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });
        await expect(page.getByText(month, { exact: false }).first()).toBeVisible({ timeout: 10_000 });
    });
});

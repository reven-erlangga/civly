import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * Regression: the procurement status could not be moved out of "Draft", and the
 * time fields opened a native time input whose OS picker rendered on top of the
 * app popover. The status is now a set of buttons, and the time picker shows the
 * hour/minute selector directly.
 */

const PROC = {
    id: "p-status",
    code: "PRJ-STATUS",
    name: "Pengadaan Status",
    budget: 1000,
    status: "Draft",
    priority: "Medium",
    progress: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
};

test.describe("procurement status & time picker", () => {
    test.beforeEach(async ({ page }) => {
        await page.addInitScript(
            (seed) => {
                localStorage.setItem("civly_local_procurements", JSON.stringify(seed.procurement));
            },
            { procurement: [PROC] },
        );
        await prepareApp(page);
        await waitForShell(page);
    });

    test("changes the status away from Draft", async ({ page }) => {
        test.setTimeout(90_000);

        await openNav(page, "Pengadaan");
        await page.getByText(PROC.name).first().click();
        await expect(page.getByTestId("procurement-detail-scroll")).toBeVisible({ timeout: 15_000 });

        const completed = page.getByRole("button", { name: "Completed", exact: true });
        await expect(completed).toBeEnabled();
        await completed.click();

        await expect(completed).toHaveAttribute("aria-pressed", "true", { timeout: 10_000 });

        const stored = await page.evaluate(() =>
            JSON.parse(localStorage.getItem("civly_local_procurements") || "[]"),
        );
        expect(stored[0].status).toBe("Completed");
    });

    test("time field opens the hour/minute selector directly", async ({ page }) => {
        test.setTimeout(90_000);

        await openNav(page, "Pengadaan");
        await page.getByText(PROC.name).first().click();
        await expect(page.getByTestId("procurement-detail-scroll")).toBeVisible({ timeout: 15_000 });

        await page.getByRole("button", { name: /Add Event/i }).first().click();
        const trigger = page.getByRole("button", { name: /09:00/ }).first();
        await expect(trigger).toBeVisible({ timeout: 15_000 });
        await trigger.click();

        await expect(page.getByText("PILIH WAKTU").last()).toBeVisible();
        // No native time input anywhere in the popup.
        await expect(page.locator('input[type="time"]')).toHaveCount(0);

        // Minutes list contains "45" (hours only go up to 23).
        await page.getByRole("button", { name: "45", exact: true }).last().click();
        await expect(page.getByRole("button", { name: /09:45/ }).first()).toBeVisible();
    });
});

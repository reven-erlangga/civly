import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * Regression: returning from a document preview to the procurement detail used
 * to jump back to the top because the restore was clamped by short content and
 * the programmatic scroll overwrote the remembered offset.
 */

const PROC = {
    id: "p-scroll",
    code: "PRJ-SCROLL",
    name: "Pengadaan Scroll",
    budget: 1000,
    status: "Draft",
    priority: "Medium",
    progress: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
};

const TASKS = Array.from({ length: 30 }, (_, i) => ({
    id: `t-${i}`,
    name: `Tugas ${i + 1}`,
    completed: false,
}));

const DOCS = [
    {
        name: "bukti-scroll.pdf",
        size: "0.1 MB",
        type: "PDF",
        uploadedAt: "2026-11-29",
        url: "https://example.test/bukti-scroll.pdf",
    },
];

test.describe("procurement detail scroll restore", () => {
    test.beforeEach(async ({ page }) => {
        await page.addInitScript(
            (seed) => {
                localStorage.setItem("civly_local_procurements", JSON.stringify(seed.procurement));
                localStorage.setItem("tasks_p-scroll", JSON.stringify(seed.tasks));
                localStorage.setItem("docs_p-scroll", JSON.stringify(seed.docs));
            },
            { procurement: [PROC], tasks: TASKS, docs: DOCS },
        );
        await prepareApp(page);
        await waitForShell(page);
    });

    test("keeps the scroll position after closing the file preview", async ({ page }) => {
        test.setTimeout(90_000);

        await openNav(page, "Pengadaan");
        await page.getByText(PROC.name).first().click();

        const scroller = page.getByTestId("procurement-detail-scroll");
        await expect(scroller).toBeVisible({ timeout: 15_000 });

        // Most pages scroll in the workspace container (.tab-instance), not in
        // their own wrapper, so drive that one with a real wheel event.
        await page.mouse.move(640, 500);
        await page.mouse.wheel(0, 700);
        await page.waitForTimeout(500);
        const before = await page
            .locator(".tab-instance")
            .last()
            .evaluate((el) => el.scrollTop);
        expect(before).toBeGreaterThan(100);

        await page.getByRole("button", { name: /Buka Berkas/i }).first().click();
        // Wait for the preview itself before using its Back button; the detail's
        // own Back is still in the DOM for a moment while the preview chunk loads.
        await expect(page.locator("iframe")).toBeVisible({ timeout: 15_000 });
        await page.waitForTimeout(600);

        await page.getByRole("button", { name: /Kembali/i }).first().click();
        await expect(page.getByTestId("procurement-detail-scroll")).toBeVisible({ timeout: 10_000 });
        await page.waitForTimeout(1200);

        const scrollTop = await page
            .locator(".tab-instance")
            .last()
            .evaluate((el) => el.scrollTop);

        expect(scrollTop).toBeGreaterThan(300);
    });
});

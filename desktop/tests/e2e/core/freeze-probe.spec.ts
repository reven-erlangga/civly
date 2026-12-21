import { test, expect } from "@playwright/test";
import { prepareApp, openNav, installTauriStub } from "../helpers";

/**
 * Regression probe for the procurement submit freeze (infinite $effect loop
 * in ProcurementDetail — fixed with untrack). The page must stay responsive
 * after submitting the wizard in all three sync scenarios.
 */
for (const scenario of ["A-no-server", "B-offline", "C-online-refused"] as const) {
    test(`no freeze after submit: ${scenario}`, async ({ page, context }) => {
        test.setTimeout(60_000);
        await prepareApp(page);
        if (scenario !== "A-no-server") {
            await page.addInitScript(() => {
                localStorage.setItem("pref_server_url", "http://localhost:8080");
                localStorage.setItem("pref_license_tier", "subscription");
            });
        }
        await installTauriStub(page);
        await page.goto("/");
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });

        if (scenario === "B-offline") {
            // Warm the lazy procurement route/wizard chunks before dropping the
            // Vite dev server, then exercise the offline submit path.
            await openNav(page, "Pengadaan");
            await page.getByRole("button", { name: /Buat Pengadaan/i }).first().click();
            await expect(page.locator("#proj-name")).toBeVisible({ timeout: 10_000 });
            await context.setOffline(true);
        } else {
            await openNav(page, "Pengadaan");
            await page.getByRole("button", { name: /Buat Pengadaan/i }).first().click();
        }
        await page.locator("#proj-name").fill("Probe Pengadaan");
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await page.locator("#proj-budget").fill("5000000");
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await page.locator("#off-name").fill("Ir. Budi Santoso");
        await page.locator("#off-title").fill("Site Manager");

        await page.evaluate(() => {
            setTimeout(() => {
                const btn = [...document.querySelectorAll("button")].find((b) =>
                    b.textContent?.includes("Simpan Data"),
                );
                if (btn && !(btn as HTMLButtonElement).disabled) btn.click();
            }, 0);
        });

        for (let i = 1; i <= 4; i++) {
            await page.waitForFunction(() => true, undefined, { timeout: 2_000 });
        }

        if (scenario !== "A-no-server") {
            // The offline path must have queued the mutation.
            await page.waitForFunction(() => {
                const q = JSON.parse(localStorage.getItem("e2e_queue") || "[]");
                return q.some((it: Record<string, unknown>) => it.entity_type === "procurement");
            }, undefined, { timeout: 5_000 });
        }
        await expect(page.locator(".app-shell").first()).toBeVisible();
        if (scenario !== "A-no-server") await context.setOffline(false);
    });
}

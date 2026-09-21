import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * E2E: Offline-First (PRD Test-Offline-1 UI analogue + reconnect survival).
 *
 * The browser build has no Tauri shell, so SQLite persistence itself is
 * covered by Rust unit tests. These specs prove the observable contract:
 * dropping the network never blocks local UI, fires no backend traffic
 * (Basic tier = local-only), and reload persistence works.
 */

test.describe("offline mode", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
    });

    test("app stays interactive after network drop (Test-Offline-1 analogue)", async ({ page, context }) => {
        await openNav(page, "Perusahaan");
        await context.setOffline(true);

        // Tab navigation is local: switching tabs must work with no network.
        await openNav(page, "Pengadaan");
        const pengadaanText = (await page.locator(".tab-instance").last().innerText()).toLowerCase();
        expect(pengadaanText).toContain("pengadaan");

        // Wizard opens and validates locally while offline.
        await openNav(page, "Perusahaan");
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        await page.fill("#company-name", "PT Offline Karya");
        await expect(page.getByRole("button", { name: /Lanjut/i }).last()).toBeEnabled();

        await context.setOffline(false);
    });

    test("zero backend traffic while offline and unlicensed", async ({ page, context }) => {
        const backendCalls: string[] = [];
        page.on("request", (req) => {
            if (/graphql/i.test(req.url())) backendCalls.push(req.url());
        });
        page.on("requestfailed", (req) => {
            if (/graphql/i.test(req.url())) backendCalls.push(`FAILED:${req.url()}`);
        });

        await context.setOffline(true);
        await openNav(page, "Perusahaan");
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        await page.fill("#company-name", "PT Offline Karya");
        // Fire the online/offline sync triggers; Basic tier must stay silent.
        await page.evaluate(() => window.dispatchEvent(new Event("online")));
        await page.waitForTimeout(500);
        expect(backendCalls).toEqual([]);

        await context.setOffline(false);
    });

    test("local preferences survive reload (restart persistence analogue)", async ({ page }) => {
        // prepareApp forces Indonesian; reload must keep it (localStorage-backed).
        await page.reload();
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
        await expect(page.locator(".dashboard-view").first()).toBeVisible({ timeout: 20_000 });
        await expect(page.getByRole("heading", { name: /overview|ikhtisar/i }).first()).toBeVisible();
        const lang = await page.evaluate(() => localStorage.getItem("pref_language"));
        expect(lang).toBe("id");
    });

    test("online event after reconnect does not crash the shell", async ({ page, context }) => {
        await context.setOffline(true);
        await openNav(page, "Perusahaan");
        await context.setOffline(false);
        await page.evaluate(() => window.dispatchEvent(new Event("online")));
        await page.waitForTimeout(500);
        await expect(page.locator(".app-shell").first()).toBeVisible();
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        await page.evaluate(() => window.dispatchEvent(new Event("online")));
        await page.waitForTimeout(500);
        expect(errors).toEqual([]);
    });

    test("boots and runs core flows with backend fully blocked (no-backend proof)", async ({ page }) => {
        // Block every backend/default-server destination; the app must not
        // need it for boot, navigation, local validation, or persistence.
        await page.route(/127\.0\.0\.1:8080|localhost:8080/, (route) => route.abort());
        const failedBackend: string[] = [];
        page.on("requestfailed", (req) => failedBackend.push(req.url()));

        await page.goto("/");
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
        await expect(page.locator(".dashboard-view").first()).toBeVisible({ timeout: 20_000 });

        // Navigate + validate locally while backend is dead.
        await openNav(page, "Perusahaan");
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        await page.fill("#company-name", "PT Tanpa Backend");
        await expect(page.getByRole("button", { name: /Lanjut/i }).last()).toBeEnabled();
        await page.keyboard.press("Escape");
        await page.waitForTimeout(500);

        // Documents page renders from local state despite dead backend.
        await openNav(page, "Dokumen");
        const text = await activeTabText(page);
        expect(text).toContain("dokumen");

        // Language preference persists locally with no backend involved.
        await page.reload();
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
        expect(await page.evaluate(() => localStorage.getItem("pref_language"))).toBe("id");
    });
});

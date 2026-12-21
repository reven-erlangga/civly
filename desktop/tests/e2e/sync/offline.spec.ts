import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText, installTauriStub } from "../helpers";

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
        // Warm the lazy route chunks while online: the Vite dev server serves
        // them over HTTP on demand, unlike the bundled desktop shell. Wait for
        // each tab's content so no dynamic import is still in flight when the
        // network drops.
        await openNav(page, "Perusahaan");
        await expect(page.locator(".tab-instance").last()).toContainText(/perusahaan/i, {
            timeout: 15_000,
        });
        await openNav(page, "Pengadaan");
        await expect(page.locator(".tab-instance").last()).toContainText(/pengadaan/i, {
            timeout: 15_000,
        });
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
        // Only real backend GraphQL endpoints, not Vite module URLs whose
        // path happens to contain a `graphql/` folder.
        const isBackendGraphql = (url: string) => {
            try {
                return new URL(url).pathname.endsWith("/graphql");
            } catch {
                return false;
            }
        };
        page.on("request", (req) => {
            if (isBackendGraphql(req.url())) backendCalls.push(req.url());
        });
        page.on("requestfailed", (req) => {
            if (isBackendGraphql(req.url())) backendCalls.push(`FAILED:${req.url()}`);
        });

        await openNav(page, "Perusahaan");
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        // Load the lazy wizard chunk first, then drop the Vite dev server.
        await context.setOffline(true);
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

    test("boots and runs core flows with backend fully blocked (no-backend proof)", async ({ page }) => {        // Block every backend/default-server destination; the app must not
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

    test("full offline loop: company created offline is queued with idempotency key and survives reload", async ({ page, context }) => {
        // Licensed subscription user with a configured server — the tier that
        // fills the sync queue while offline. The Tauri stub backs persistence.
        await page.addInitScript(() => {
            localStorage.setItem("pref_server_url", "http://localhost:8080");
            localStorage.setItem("pref_license_tier", "subscription");
        });
        await installTauriStub(page);

        // Only actual backend traffic (not Vite module URLs). Opening the list
        // may probe the configured server in the background (fetch local first,
        // backend second) — but the queued create MUTATION must never be sent.
        const mutationAttempts: string[] = [];
        page.on("request", (req) => {
            if (/localhost:8080/.test(req.url()) && (req.postData() ?? "").includes("CreateCompany")) {
                mutationAttempts.push(req.url());
            }
        });

        // Boot with the stub active.
        await page.reload();
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
        await openNav(page, "Perusahaan");

        // Go offline, then create a company through the wizard.
        await context.setOffline(true);
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        await page.fill("#company-name", "PT Offline Karya");
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await page.getByRole("button", { name: /Simpan Data/i }).click();

        // The mutation is queued locally with an idempotency key, held as
        // pending — and zero bytes reached the network.
        await page.waitForFunction(() => {
            const q = JSON.parse(localStorage.getItem("e2e_queue") || "[]");
            return q.some(
                (it: Record<string, unknown>) =>
                    it.entity_type === "company" && it.action === "create" && !!it.idempotency_key,
            );
        }, { timeout: 10_000 });
        const history = await page.evaluate(() => localStorage.getItem("e2e_history") || "[]");
        expect(JSON.parse(history)).toEqual(
            expect.arrayContaining([expect.objectContaining({ entity_type: "company", action: "create", status: "pending" })]),
        );
        expect(mutationAttempts).toEqual([]);

        // Data survives a restart (reload analogue) — local-first guarantee.
        // (Back online: an offline browser can't even load the dev server.)
        await context.setOffline(false);
        await page.reload();
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
        await openNav(page, "Perusahaan");
        await expect(page.locator(".tab-instance").last()).toContainText("PT Offline Karya", { timeout: 10_000 });

        await context.setOffline(false);
    });
});

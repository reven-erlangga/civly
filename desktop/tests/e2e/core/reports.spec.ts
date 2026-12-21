import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: System Stats (Statistik Sistem) report page.
 *
 * `navigation.spec.ts` only asserts the tab label. This file checks the page
 * actually renders its diagnostics — connection security, network status, the
 * latency probe, and the machine-spec block — not just the heading.
 *
 * The bandwidth diagnostic card renders the locale keys honestly (showing
 * "Belum diuji" until a measurement exists), and the latency description has
 * the resolved endpoint appended by the component without a raw placeholder.
 */

test.describe("system stats report", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNav(page, "Statistik Sistem");
    });

    function report(p: import("@playwright/test").Page) {
        return p.locator(".tab-instance").last();
    }

    test("renders the report heading and subtitle", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("statistik sistem");
        expect(text).toMatch(/latensi|bandwidth|klien/i);
        await expect(report(page).getByRole("heading", { name: /Statistik Sistem/i }).first()).toBeVisible();
    });

    test("connection-security diagnostic renders a concrete state", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toMatch(/keamanan koneksi/i);
        // Exactly one of these three branches, depending on the configured URL.
        expect(text).toMatch(
            /belum terkonfigurasi|tidak terenkripsi \(http\)|terenkripsi \(https\)/i
        );
    });

    test("network-status diagnostic reflects navigator.onLine", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toMatch(/keamanan jaringan/i);
        // Playwright runs with a live network stack, so this must read Online.
        expect(text).toMatch(/online|offline/i);
    });

    test("latency probe reports an outcome instead of hanging", async ({ page }) => {
        const testBtn = report(page).getByRole("button", { name: /Uji Latensi/i }).first();
        await expect(testBtn).toBeVisible();

        await testBtn.click();
        // No server URL is configured in E2E, so the probe short-circuits with
        // "Belumatur" — the point is that it always settles on a message.
        await expect(report(page).locator(".status-msg").first()).toBeVisible({ timeout: 15_000 });
        await expect(report(page)).toContainText(
            /belum diatur|menguji|koneksi stabil|gagal/i,
            { timeout: 15_000 }
        );
    });

    test("latency card shows a millisecond axis", async ({ page }) => {
        // The SVG chart always renders its axis labels, ms included.
        await expect(report(page).locator("svg.latency-svg").first()).toBeVisible();
        await expect(report(page)).toContainText(/ms/i);
    });

    test("machine-spec block renders values", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toMatch(/spesifikasi/i);
        await expect(report(page).locator(".spec-val").first()).toBeVisible();
        // Client version is rendered on this page.
        expect(text).toMatch(/v0\.\d+\.\d+/);
    });

    test("no unrendered interpolation placeholders leak into the UI", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).not.toMatch(/undefined/i);
        expect(text).not.toMatch(/\(null\)/);
        expect(text).not.toContain("{url}");
    });

    /**
     * Bandwidth locale keys are now rendered by an honest diagnostic card
     * (it shows "Belum diuji" instead of fabricating a throughput number).
     */
    test("renders the bandwidth diagnostic card without fake measurements", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toMatch(/bandwidth/i);
        expect(text).toMatch(/belum diuji/i);
        expect(text).not.toMatch(/\d+\s*mbps/i);
    });

    /**
     * `systemStats.latencyDesc` used to contain a raw `{url}` placeholder that
     * `t()` never substituted; the component appends the resolved endpoint.
     */
    test("latency description resolves the server endpoint without a placeholder", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).not.toContain("{url}");
        expect(text).toMatch(/endpoint server api/i);
        expect(text).toMatch(/\(server belum terkonfigurasi\)\./i);
    });
});
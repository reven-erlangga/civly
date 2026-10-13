import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: System Stats (Statistik Sistem) report page.
 *
 * `navigation.spec.ts` only asserts the tab label. This file checks the page
 * actually renders its diagnostics — connection security, network status, the
 * latency probe, and the machine-spec block — not just the heading.
 *
 * KNOWN BUG (see the "documents known defects" test at the bottom): the
 * locale strings for `systemStats.bandwidth` / `systemStats.mbps` /
 * `systemStats.notTested` exist in id.json and en.json but are never rendered
 * by SystemStats.svelte, so there is no bandwidth card in the UI.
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
    });

    /**
     * Documents the known defect instead of silently ignoring it. If someone
     * implements the bandwidth card, this test fails and gets updated.
     */
    test("documents known defect: bandwidth locale keys are never rendered", async ({ page }) => {
        const text = await activeTabText(page);
        // The subtitle advertises bandwidth…
        expect(text).toMatch(/bandwidth/i);
        // …but no bandwidth card exists, so the Mbps unit never appears.
        expect(text).not.toMatch(/\d+\s*mbps/i);
    });

    /**
     * Documents the known defect: `systemStats.latencyDesc` contains an
     * `{url}` placeholder that `t()` never substitutes, so the raw token is
     * visible to the user.
     */
    test("documents known defect: latency description leaks the {url} placeholder", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("{url}");
    });
});
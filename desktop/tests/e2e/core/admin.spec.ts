import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: Administration & analytics pages.
 *
 * These cover the sidebar admin sections (Backup & Restore, Activity Logs,
 * System Stats, Preferences) that render offline with meaningful headings and
 * controls.
 */

test.describe("administration & analytics", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
    });

    test("system stats page renders diagnostics", async ({ page }) => {
        await openNav(page, "Statistik Sistem");
        const text = await activeTabText(page);
        expect(text).toContain("statistik sistem");
        expect(text).toMatch(/latensi|latency|server/i);
    });

    test("activity logs page renders the log browser", async ({ page }) => {
        await openNav(page, "Log Aktivitas");
        const text = await activeTabText(page);
        expect(text).toContain("log aktivitas");
        expect(text).toMatch(/success|sukses|info|warning|error|semua/i);
    });

    test("backup & restore page renders snapshot controls", async ({ page }) => {
        await openNav(page, "Cadangan & Pulihkan");
        const text = await activeTabText(page);
        expect(text).toContain("cadangan");
        expect(text).toMatch(/snapshot|riwayat|buat/i);
    });

    test("preferences page renders server config", async ({ page }) => {
        await openNav(page, "Preferensi");
        const text = await activeTabText(page);
        expect(text).toContain("preferensi");
        expect(text).toContain("server");
    });
});

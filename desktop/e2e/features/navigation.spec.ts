import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: application navigation.
 *
 * The app is a tab-driven desktop shell. Every sidebar item should open its
 * corresponding feature tab and render the expected heading / content.
 */

test.describe("application navigation", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
    });

    test("dashboard renders the overview and stat cards", async ({ page }) => {
        await expect(page.locator(".dashboard-view").first()).toBeVisible();
        await expect(page.getByRole("heading", { name: /Ikhtisar|Overview/i }).first()).toBeVisible();
        const text = await activeTabText(page);
        expect(text).toContain("total proyek");
    });

    test("companies tab opens the company management page", async ({ page }) => {
        await openNav(page, "Perusahaan");
        const text = await activeTabText(page);
        expect(text).toContain("perusahaan");
        expect(text).toMatch(/tambah perusahaan|tidak ada data|belum ada/i);
    });

    test("documents tab opens the files page", async ({ page }) => {
        await openNav(page, "Dokumen");
        const text = await activeTabText(page);
        expect(text).toContain("dokumen");
    });

    test("projects tab opens the project management page", async ({ page }) => {
        await openNav(page, "Proyek");
        const text = await activeTabText(page);
        expect(text).toContain("proyek");
        expect(text).toMatch(/proyek baru|tidak ada data/i);
    });

    test("procurement tab opens the procurement page", async ({ page }) => {
        await openNav(page, "Pengadaan");
        const text = await activeTabText(page);
        expect(text).toContain("procurement");
    });

    test("tickets tab opens the support tickets page", async ({ page }) => {
        await openNav(page, "Tiket");
        const text = await activeTabText(page);
        expect(text).toContain("tiket dukungan");
        expect(text).toContain("buat ticket");
    });

    test("system stats tab opens the reports page", async ({ page }) => {
        await openNav(page, "Statistik Sistem");
        const text = await activeTabText(page);
        expect(text).toContain("statistik sistem");
    });

    test("activity logs tab opens the logs page", async ({ page }) => {
        await openNav(page, "Log Aktivitas");
        const text = await activeTabText(page);
        expect(text).toContain("log aktivitas");
    });

    test("backup & restore tab opens the backup page", async ({ page }) => {
        await openNav(page, "Cadangan & Pulihkan");
        const text = await activeTabText(page);
        expect(text).toContain("cadangan");
    });

    test("preferences tab opens the settings page", async ({ page }) => {
        await openNav(page, "Preferensi");
        const text = await activeTabText(page);
        expect(text).toContain("preferensi");
        expect(text).toContain("konfigurasi server");
    });

    test("multiple tabs remain open and can be switched back", async ({ page }) => {
        await openNav(page, "Proyek");
        await openNav(page, "Tiket");
        // Both tabs should exist in the tab strip alongside the dashboard.
        const tabCount = await page.locator(".tab-item").count();
        expect(tabCount).toBeGreaterThanOrEqual(3); // dashboard + proyek + tiket
        await expect(page.locator(".tab-strip")).toBeVisible();
        // Switch back to the projects tab and confirm its content renders.
        await page.locator(".tab-item", { hasText: "Proyek" }).first().click();
        await page.waitForTimeout(500);
        const text = await activeTabText(page);
        expect(text).toContain("proyek");
    });
});

import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";

/**
 * Feature tests: Preferences (Preferensi).
 *
 * `navigation.spec.ts` only checks that the tab opens. This file drives the
 * actual controls — server URL validation, font size, page layout, language —
 * and asserts the settings survive a reload (localStorage persistence).
 */

test.describe("preferences", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNav(page, "Preferensi");
    });

    function panel(page: import("@playwright/test").Page) {
        return page.locator(".tab-instance").last();
    }

    test("renders every settings section", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("preferensi");
        expect(text).toMatch(/konfigurasi server/i);
        expect(text).toMatch(/personalisasi/i);
        expect(text).toMatch(/keamanan|izin/i);
        expect(text).toMatch(/pembaruan|versi klien/i);
    });

    test("server URL field starts empty and Simpan validates bad input", async ({ page }) => {
        const input = panel(page).locator("input[type='url'], input[type='text']").first();
        await expect(input).toBeVisible();
        await expect(input).toHaveValue("");

        const save = panel(page).getByRole("button", { name: /^Simpan$/ }).first();
        await input.fill("bukan-url");
        await save.click();

        // The panel must reject it inline instead of saving garbage.
        await expect(panel(page)).toContainText(/format url tidak valid|url tidak boleh kosong/i);
    });

    test("a valid server URL is accepted and persisted", async ({ page }) => {
        const input = panel(page).locator("input[type='url'], input[type='text']").first();
        const save = panel(page).getByRole("button", { name: /^Simpan$/ }).first();

        await input.fill("https://api.civly.test");
        await save.click();
        await expect(panel(page)).toContainText(/berhasil disimpan/i);

        await page.reload();
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 30_000 });
        await openNav(page, "Preferensi");
        const reloaded = panel(page).locator("input[type='url'], input[type='text']").first();
        await expect(reloaded).toHaveValue("https://api.civly.test");
    });

    test("font size control changes the UI text scale", async ({ page }) => {
        const large = panel(page).getByRole("button", { name: /^Besar$/ }).first();
        const small = panel(page).getByRole("button", { name: /^Kecil$/ }).first();
        await expect(large).toBeVisible();
        await expect(small).toBeVisible();

        const scaleOf = async () =>
            page.evaluate(() =>
                getComputedStyle(document.documentElement).getPropertyValue("--text-scale").trim()
            );

        await large.click();
        await expect.poll(scaleOf).not.toBe("");

        const largeScale = await scaleOf();
        await small.click();
        const smallScale = await scaleOf();

        expect(largeScale).not.toBe(smallScale);
        // Larger text must scale up.
        expect(parseFloat(largeScale)).toBeGreaterThan(parseFloat(smallScale));
    });

    test("page layout offers all four alignments", async ({ page }) => {
        for (const label of [/^Kiri$/, /^Tengah$/, /^Kanan$/, /^Penuh$/]) {
            await expect(panel(page).getByRole("button", { name: label }).first()).toBeVisible();
        }
    });

    test("switching language to English re-renders the panel", async ({ page }) => {
        await panel(page).getByRole("button", { name: /^English$/ }).first().click();
        // EN dict is lazy-loaded — poll until the panel re-renders in English.
        await expect
            .poll(async () => activeTabText(page), { timeout: 10_000 })
            .toMatch(/server configuration|personalization|preferences/i);

        // Switch back so the assertion is self-contained.
        await panel(page).getByRole("button", { name: /^Indonesia$/ }).first().click();
        await expect(panel(page)).toContainText(/konfigurasi server/i);
    });

    test("reset server action is available", async ({ page }) => {
        await expect(
            panel(page).getByRole("button", { name: /Reset Server/i }).first()
        ).toBeVisible();
    });

    test("performance mode applies the tier immediately and persists", async ({ page }) => {
        const p = panel(page);
        const low = p.getByRole("button", { name: /^Hemat$/ }).first();
        const auto = p.getByRole("button", { name: /^Otomatis$/ }).first();
        await expect(low).toBeVisible();
        await low.click();
        await expect(page.evaluate(() => localStorage.getItem("pref_perf_tier"))).resolves.toBe(
            "low",
        );
        await expect
            .poll(() => page.evaluate(() => document.body.classList.contains("perf-low")))
            .toBe(true);
        await expect(p).toContainText(/Akselerasi GPU|GPU acceleration/i);

        await auto.click();
        await expect(page.evaluate(() => localStorage.getItem("pref_perf_tier"))).resolves.toBe(
            "auto",
        );
    });
});
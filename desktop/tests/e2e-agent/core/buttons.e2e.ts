import { test } from "@e2e-dev/web";
import { expect } from "e2e";

test.beforeEach(async ({ browser }) => {
    await browser.addInitScript(() => {
        localStorage.setItem("pref_wizard_done", "1");
        localStorage.setItem("pref_permission_notifications_decision", "false");
        localStorage.setItem("pref_permission_microphone_decision", "false");
        localStorage.setItem("pref_language", "id");
    });
});

test.describe("global buttons & controls coverage e2e", () => {
    test("positive: verify theme toggle, language selector, quick actions, and tab close buttons", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // 1. Theme toggle button
        const themeBtn = browser.locator("button[aria-label='Toggle Theme']");
        await expect(themeBtn).toBeVisible();
        const initialTheme = await browser.locator(".app-shell").getAttribute("data-theme");
        await themeBtn.click();
        const nextTheme = await browser.locator(".app-shell").getAttribute("data-theme");
        expect(nextTheme).not.toBe(initialTheme);

        // 2. Language selector dropdown button
        const langBtn = browser.locator("header button[aria-haspopup='menu']");
        await expect(langBtn).toBeVisible();
        await agent.act("klik tombol pilihan bahasa di header navigasi");
        await agent.assert("menu pilihan bahasa muncul di layar");

        // 3. Quick Actions button
        const quickBtn = browser.locator("header div[role='button'][title='Quick Actions']");
        await expect(quickBtn).toBeVisible();
        await agent.act("klik tombol Quick Actions di header");
        await agent.assert("menu aksi cepat muncul menampilkan opsi proyek atau backup");

        // 4. Open a new tab via sidebar and verify tab close button
        await agent.act("klik menu navigasi Pengadaan di sidebar");
        const closeTabBtn = browser.locator("button[aria-label='Close tab']").first();
        await expect(closeTabBtn).toBeVisible();

        // 5. Click close tab button
        await agent.act("klik tombol tutup tab untuk menutup tab yang sedang aktif");
        await expect(browser.locator(".app-shell")).toBeVisible();
    });

    test("negative: verify disabled button states and unclickable conditions", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // 1. Open Perusahaan wizard modal
        await agent.act("buka menu Perusahaan dan klik tombol Tambah Perusahaan");
        const modal = browser.locator("[role='dialog']").last();
        await expect(modal).toBeVisible();

        // 2. Negative assertion: Next/Lanjut button must be disabled when required inputs are empty
        const lanjutBtn = modal.getByRole("button", { name: /Lanjut/i }).last();
        await expect(lanjutBtn).toBeDisabled();

        // 3. Agent assertion: form blocks proceeding with empty required fields
        await agent.assert("tombol Lanjut dalam status dinonaktifkan dan tidak bisa diklik saat nama perusahaan masih kosong");

        // 4. Close modal via Tutup button
        const closeBtn = modal.getByRole("button", { name: /Tutup/i }).first();
        await expect(closeBtn).toBeVisible();
        await agent.act("klik tombol Tutup untuk menutup modal dialog");
        await expect(modal).not.toBeVisible();
    });
});

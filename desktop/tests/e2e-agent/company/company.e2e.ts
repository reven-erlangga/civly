import { test } from "@e2e-dev/web";
import { expect } from "e2e";

test.beforeEach(async ({ browser }) => {
    // Seed onboarding so tests land directly on the main app shell
    await browser.addInitScript(() => {
        localStorage.setItem("pref_wizard_done", "1");
        localStorage.setItem("pref_permission_notifications_decision", "false");
        localStorage.setItem("pref_permission_microphone_decision", "false");
        localStorage.setItem("pref_language", "id");
    });
});

test.describe("company module dynamic e2e", () => {
    test("positive: dynamically navigate to company and verify table or empty list", async ({ app, agent, screen, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Agent-driven dynamic action: navigate via UI
        await agent.act("klik menu navigasi Perusahaan di sidebar");

        // Dynamic assertion with agent: checks company page or empty state
        await agent.assert("halaman perusahaan terbuka dan menampilkan judul atau status data perusahaan");

        // Deterministic assertion: Tambah Perusahaan button visible
        await expect(screen.getByRole("button", { name: "Tambah Perusahaan", exact: true })).toBeVisible();

        // Active interaction: click Tambah Perusahaan and fill details
        await agent.act("klik tombol Tambah Perusahaan untuk membuka formulir");
        const modal = browser.locator("[role='dialog']").last();
        await expect(modal).toBeVisible();

        const testName = `PT Cakrawala Mandiri ${Date.now().toString(36).slice(-4)}`;
        await browser.locator("#company-name").fill(testName);

        // Advance through steps and save
        await modal.getByRole("button", { name: /Lanjut/i }).last().click();
        await modal.getByRole("button", { name: /Lanjut/i }).last().click();
        await modal.getByRole("button", { name: /Simpan Data/i }).click();
        await expect(modal).not.toBeVisible({ timeout: 10_000 });

        // Verify company name appears in the company table/list
        await agent.assert("perusahaan yang baru saja dibuat tampil pada daftar atau tabel perusahaan");
        await expect(browser.locator(".tab-instance")).toContainText(testName);
    });

    test("negative: reject empty company name when submitting create form", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Open Perusahaan and trigger Tambah Perusahaan
        await agent.act("buka menu Perusahaan dan klik tombol Tambah Perusahaan");

        // Verify the modal opened using browser.locator
        const modal = browser.locator("[role='dialog']").last();
        await expect(modal).toBeVisible();
        await expect(browser.locator("#company-name")).toBeVisible();

        // Negative condition: Lanjut button must be disabled when company name is empty
        const nextBtn = modal.getByRole("button", { name: /Lanjut/i }).last();
        await expect(nextBtn).toBeDisabled();

        // Agent verifies form validation prevents proceeding
        await agent.assert("tombol Lanjut dalam keadaan dinonaktifkan");

        // Close modal
        const closeBtn = modal.getByRole("button", { name: /Tutup/i }).first();
        await closeBtn.click();
        await expect(modal).not.toBeVisible();
    });
});

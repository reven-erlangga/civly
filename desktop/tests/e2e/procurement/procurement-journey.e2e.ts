import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { setupAgentTest } from "../helpers/agent-setup";

test.beforeEach(async ({ browser }) => {
    await setupAgentTest(browser);
});

test.describe("procurement journey and creation e2e", () => {
    test("positive: complete journey creating new company then procurement", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // 1. Journey step 1: Open Perusahaan and create a company
        await agent.act("klik menu Perusahaan di sidebar lalu klik Tambah Perusahaan");
        const companyModal = browser.locator("[role='dialog']").last();
        await expect(companyModal).toBeVisible();

        // Fill company details
        const uniqueCompany = `PT Mitra Karya ${Date.now().toString(36).slice(-4)}`;
        await browser.locator("#company-name").fill(uniqueCompany);
        await browser.locator("#company-code").fill("MKR");

        // Proceed through wizard steps
        await companyModal.getByRole("button", { name: /Lanjut/i }).last().click();
        await companyModal.getByRole("button", { name: /Lanjut/i }).last().click();
        await companyModal.getByRole("button", { name: /Simpan Data/i }).click();
        await expect(companyModal).not.toBeVisible({ timeout: 10_000 });

        // 2. Journey step 2: Navigate to Pengadaan and create new procurement
        await agent.act("klik menu navigasi Pengadaan di sidebar");
        await agent.assert("halaman pengadaan terbuka");

        await agent.act("klik tombol Buat Pengadaan atau Tambah Pengadaan");
        const procModal = browser.locator("[role='dialog']").last();
        await expect(procModal).toBeVisible();

        // Fill procurement details
        const uniqueProject = `Proyek Jembatan ${Date.now().toString(36).slice(-4)}`;
        await browser.locator("#proj-name").fill(uniqueProject);

        // Step 1 -> Step 2
        await procModal.getByRole("button", { name: /Lanjut/i }).last().click();
        await browser.locator("#proj-budget").fill("500000000");

        // Step 2 -> Step 3
        await procModal.getByRole("button", { name: /Lanjut/i }).last().click();
        await browser.locator("#off-name").fill("Ir. Handoko");
        await browser.locator("#off-title").fill("Project Manager");

        // Submit procurement
        await procModal.getByRole("button", { name: /Simpan Data/i }).click();

        // Verify completion with agent
        await agent.assert("pengadaan berhasil disimpan atau tab detail pengadaan terbuka di layar");
    });

    test("negative: reject procurement creation with missing required fields in wizard steps", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Open Pengadaan
        await agent.act("buka menu Pengadaan dan klik tombol Buat Pengadaan");
        const procModal = browser.locator("[role='dialog']").last();
        await expect(procModal).toBeVisible();

        // Step 0 negative check: Lanjut button disabled when name is empty
        const nextBtn = procModal.getByRole("button", { name: /Lanjut/i }).last();
        await expect(nextBtn).toBeDisabled();

        // Fill name and go to Plan step
        await browser.locator("#proj-name").fill("Proyek Uji Validasi");
        await nextBtn.click();

        // Step 1 negative check: Budget must be > 0
        await expect(nextBtn).toBeDisabled();

        // Close modal
        const closeBtn = procModal.getByRole("button", { name: /Tutup/i }).first();
        await closeBtn.click();
        await expect(procModal).not.toBeVisible();
    });
});

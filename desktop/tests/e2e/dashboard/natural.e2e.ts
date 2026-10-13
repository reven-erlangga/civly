import { test } from "@e2e-dev/web";
import { expect } from "e2e";

/**
 * Natural language / AI-assisted test using tester.army/e2e.
 *
 * Pre-seeds onboarding flags in localStorage so the agent lands directly on the main dashboard.
 */
test.beforeEach(async ({ browser }) => {
    await browser.addInitScript(() => {
        localStorage.setItem("pref_wizard_done", "1");
        localStorage.setItem("pref_permission_notifications_decision", "false");
        localStorage.setItem("pref_permission_microphone_decision", "false");
        localStorage.setItem("pref_language", "id");
    });
});

test("dashboard navigation and natural verification", async ({ app, agent, screen, browser }) => {
    // 1. Open root path
    await app.open("/");
    await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

    // 2. Active AI agent step: check overview stats
    await agent.assert("halaman ikhtisar dasbor menampilkan kartu statistik pengadaan dan mitra kontraktor");

    // 3. Active AI interaction: click Lihat Semua / View All on Contractor Partners
    await agent.act("klik tombol Lihat Semua pada bagian Mitra Kontraktor untuk melihat daftar perusahaan");

    // 4. Assert tab Perusahaan is active
    await agent.assert("tab Perusahaan terbuka dan menampilkan halaman daftar perusahaan");
    await expect(browser.locator(".tab-instance")).toContainText(/perusahaan/i);

    // 5. Navigate back to Dasbor via sidebar
    await agent.act("klik menu Dasbor di sidebar untuk kembali ke layar utama");
    await agent.assert("layar kembali menampilkan ikhtisar dasbor");
});

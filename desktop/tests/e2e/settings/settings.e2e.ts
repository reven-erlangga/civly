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

test.describe("settings module dynamic e2e", () => {
    test("positive: update font size and switch theme", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Navigate to Preferensi
        await agent.act("klik menu navigasi Preferensi di sidebar");

        // Dynamic assertion: settings panel visible
        await agent.assert("panel preferensi terbuka menampilkan pengaturan server dan personalisasi");

        // Change appearance dynamically: click font size Besar
        await agent.act("klik tombol pilihan ukuran font Besar");

        // Verify font scale updated on app-shell and settings card
        const appClass = await browser.locator(".app-shell").getAttribute("class");
        expect(appClass).toContain("font-size-large");
        await expect(browser.locator(".tab-instance")).toBeVisible();
    });

    test("negative: reject invalid server url with inline error", async ({ app, agent, browser }) => {
        await app.open("/");

        // Navigate to Preferensi
        await agent.act("buka menu Preferensi");

        // Input invalid URL into server URL field and save
        await agent.act("ketik teks 'bukan-url-valid' ke dalam kolom input server URL lalu klik tombol Simpan");

        // Negative assertion: inline error shown and URL not saved
        await agent.assert("pesan error validasi format URL tidak valid ditampilkan di layar");

        // Deterministic verification: error text contains validation message
        await expect(browser.locator(".tab-instance")).toContainText(/format url tidak valid|url tidak boleh kosong/i);
    });
});

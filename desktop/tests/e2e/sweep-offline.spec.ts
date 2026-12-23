import { test, expect, type Page } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "./helpers";

/**
 * Sweep OFFLINE (tanpa backend): semua navigasi + tab + interaksi inti.
 * - Hard assert: tiap tab terbuka berisi konten + nol pageerror.
 * - Soft assert: interaksi eksploratif (dilaporkan, tidak menggagalkan).
 */

const SIDEBAR_TABS = [
    "Dasbor",
    "Perusahaan",
    "Dokumen",
    "Pengadaan",
    "Statistik Sistem",
    "Log Aktivitas",
    "Cadangan & Pulihkan",
    "Preferensi",
];

const NAVBAR_TABS: [string, string][] = [
    ["Catatan Tempel", "header button[title=\"Catatan Tempel\"]"],
    ["Tempat Sampah", "header button[title=\"Tempat Sampah\"]"],
    ["Kalender Acara", "header button[title=\"Kalender Acara\"]"],
];

test.describe("sweep offline: navigasi + tab + interaksi", () => {
    let errors: string[] = [];

    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await page.addInitScript(() => {
            localStorage.setItem("pref_license_tier", "basic");
            localStorage.removeItem("pref_server_url");
        });
        errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        await waitForShell(page);
        await expect(page.locator(".app-shell")).toBeVisible({ timeout: 15_000 });
    });

    test.afterEach(() => {
        expect(errors, "tidak boleh ada uncaught pageerror").toEqual([]);
    });

    test("semua tab sidebar terbuka berisi konten", async ({ page }) => {
        for (const name of SIDEBAR_TABS) {
            await test.step(name, async () => {
                await page.locator("aside .nav-item", { hasText: name }).first().click();
                const tab = page.locator(".tab-instance").last();
                await expect(tab).toBeVisible({ timeout: 10_000 });
                const text = ((await tab.innerText()) ?? "").trim();
                expect(text.length, `${name} tidak boleh kosong`).toBeGreaterThan(30);
            });
        }
    });

    test("tab navbar (notes/trash/events) terbuka", async ({ page }) => {
        for (const [name, sel] of NAVBAR_TABS) {
            await test.step(name, async () => {
                await page.locator(sel).first().click();
                const tab = page.locator(".tab-instance").last();
                await expect(tab).toBeVisible({ timeout: 10_000 });
                const text = ((await tab.innerText()) ?? "").trim();
                expect(text.length, `${name} tidak boleh kosong`).toBeGreaterThan(10);
            });
        }
    });

    test("wizard perusahaan terbuka & bisa dibatalkan", async ({ page }) => {
        await openNav(page, "Perusahaan");
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        // batal via tombol Batal/close
        const cancel = page.getByRole("button", { name: /Batal|Tutup/i }).last();
        if (await cancel.isVisible().catch(() => false)) await cancel.click();
        await page.keyboard.press("Escape").catch(() => {});
    });

    test("sticky note: tambah + edit judul langsung di kartu", async ({ page }) => {
        await page.locator('header button[title="Catatan Tempel"]').first().click();
        const title = `E2E lokal ${Date.now()}`;
        await page.getByRole("button", { name: /Tambah Sticky/ }).click();
        const card = page.locator(".tab-instance").last();
        await expect(card.getByPlaceholder("Judul Note...").first()).toBeVisible({ timeout: 10_000 });
        await card.getByPlaceholder("Judul Note...").first().fill(title);
        await card.getByPlaceholder("Tuliskan catatan langsung di sini...").first().fill("isi");
        // blur untuk trigger save
        await page.locator(".tab-instance").last().click({ position: { x: 10, y: 10 } });
        await page.waitForTimeout(800);
        // judul tinggal di <input> → assert via value, bukan innerText.
        // Catatan: di mode browser (tanpa Tauri) notes tidak persist reload
        // (persistensi SQLite hanya di shell Tauri) — jadi cukup in-session.
        await expect(card.getByPlaceholder("Judul Note...").first()).toHaveValue(title, { timeout: 10_000 });
    });

    test("search, quick-create, tema (soft check)", async ({ page }) => {
        await expect.soft(page.getByPlaceholder("Pencarian Cepat")).toBeVisible({ timeout: 8_000 });
        await page.locator('header [title="Quick Actions"]').first().click({ force: true });
        await expect.soft(page.locator("text=Buat Pengadaan")).toBeVisible({ timeout: 5_000 });
        await page.keyboard.press("Escape").catch(() => {});
        const themeBtn = page.locator('header [title="Ganti Tema"]').first();
        if (await themeBtn.isVisible().catch(() => false)) {
            await themeBtn.click();
            await page.waitForTimeout(400);
        }
    });

    test("settings: simpan URL server lewat UI", async ({ page }) => {
        await openNav(page, "Preferensi");
        await page.getByPlaceholder("URL Server").fill("http://127.0.0.1:8090");
        await page.getByRole("button", { name: /^Simpan$/ }).click();
        await expect(page.locator(".tab-instance").last()).toContainText(/berhasil disimpan/i, { timeout: 10_000 });
    });
});

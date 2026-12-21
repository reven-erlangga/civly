import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText, installTauriStub } from "../helpers";

/**
 * Feature tests: real interactions inside pages that were previously only
 * proven to render — sticky note creation, quick actions menu, notifications
 * panel, and the settings language toggle.
 */

test.describe("in-page interactions", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
    });

    test("creates a sticky note from the notes canvas", async ({ page }) => {
        await page.getByTitle("Catatan Tempel").first().click();
        await page.waitForTimeout(500);

        const addBtn = page.getByRole("button", { name: /Tambah Sticky/i }).first();
        await expect(addBtn).toBeVisible({ timeout: 10_000 });
        await addBtn.click();

        // The note is appended optimistically with the default title.
        await page.waitForFunction(
            () =>
                [...document.querySelectorAll("input")].some(
                    (el) => (el as HTMLInputElement).value === "Catatan Baru",
                ),
            { timeout: 10_000 },
        );
    });

    test("quick actions menu opens with its entries", async ({ page }) => {
        await page.getByTitle("Quick Actions").first().click();

        await expect(page.getByText("Cadangkan Sekarang").first()).toBeVisible({
            timeout: 5_000,
        });
        await expect(page.getByText("Buat Pengadaan").first()).toBeVisible();
    });

    test("notification bell opens the notifications panel", async ({ page }) => {
        await page.getByTitle("Notifikasi").first().click();

        // The panel mounts the notification list UI (empty state or items).
        const tabText = (await activeTabText(page)) || "";
        const panelVisible = await page
            .locator(".notifications-panel, [class*='notif']")
            .first()
            .isVisible()
            .catch(() => false);
        expect(tabText.length > 0 || panelVisible).toBe(true);

        // Clicking again must not crash the shell.
        await page.getByTitle("Notifikasi").first().click();
        await expect(page.locator(".app-shell").first()).toBeVisible();
    });

    test("language switch in settings persists to localStorage", async ({ page }) => {
        await openNav(page, "Preferensi");

        const englishBtn = page.getByRole("button", { name: /^English$/ }).first();
        await expect(englishBtn).toBeVisible({ timeout: 10_000 });
        await englishBtn.click();

        await expect(page.evaluate(() => localStorage.getItem("pref_language"))).resolves.toBe("en");

        // Switch back to Indonesian for a deterministic app state.
        await page.getByRole("button", { name: /^Indonesia$/ }).first().click();
        await expect(page.evaluate(() => localStorage.getItem("pref_language"))).resolves.toBe("id");
    });

    test("uploads a local document into the others folder (offline-first)", async ({ page }) => {
        await openNav(page, "Dokumen");

        await page.getByRole("button", { name: /Tambah Dokumen/i }).first().click();
        await expect(page.getByText("Unggah Dokumen").first()).toBeVisible({ timeout: 10_000 });

        await page.locator('input[type="file"]').first().setInputFiles({
            name: "e2e-upload-test.txt",
            mimeType: "text/plain",
            buffer: Buffer.from("isi dokumen e2e"),
        });
        await page.getByRole("button", { name: /Unggah Sekarang/i }).click();

        // The document is stored locally and shows up in the explorer.
        await expect(
            page.locator(".tab-instance").last().getByText("e2e-upload-test.txt").first(),
        ).toBeVisible({ timeout: 10_000 });
    });

    test("creates a procurement through the full wizard and survives reload", async ({ page, context }) => {
        test.setTimeout(60_000);
        // Single boot with the stub installed up-front (matches the offline loop test).
        await page.addInitScript(() => {
            localStorage.setItem("pref_wizard_done", "1");
            localStorage.setItem("pref_permission_notifications_decision", "false");
            localStorage.setItem("pref_permission_microphone_decision", "false");
            localStorage.setItem("pref_language", "id");
            localStorage.setItem("pref_server_url", "http://localhost:8080");
            localStorage.setItem("pref_license_tier", "subscription");
        });
        await installTauriStub(page);
        await page.goto("/");
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
        // Warm the lazy route + wizard chunks before dropping the dev server.
        await openNav(page, "Pengadaan");
        await page.getByRole("button", { name: /Buat Pengadaan/i }).first().click();
        const nameInput = page.locator("#proj-name");
        await expect(nameInput).toBeVisible({ timeout: 10_000 });
        await context.setOffline(true);

        await nameInput.fill("Pengadaan E2E Jembatan");
        // Step 2 requires budget > 0, step 3 requires an officer.
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await page.locator("#proj-budget").fill("5000000");
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await page.locator("#off-name").fill("Ir. Budi Santoso");
        await page.locator("#off-title").fill("Site Manager");
        await page.getByRole("button", { name: /Simpan Data/i }).click();

        // submitForm queues the mutation locally before any network attempt.
        await page.waitForFunction(() => {
            const q = JSON.parse(localStorage.getItem("e2e_queue") || "[]");
            return q.some((it: Record<string, unknown>) => it.entity_type === "procurement");
        }, undefined, { timeout: 20_000 });

        // Persisted locally by the stub, still listed after a restart analogue.
        await context.setOffline(false);
        await page.reload();
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
        await openNav(page, "Pengadaan");
        await expect(
            page.locator(".tab-instance").last().getByText("Pengadaan E2E Jembatan").first(),
        ).toBeVisible({ timeout: 10_000 });
    });

    test("quick search overlay lists navigation entries", async ({ page }) => {
        await page.getByPlaceholder("Pencarian Cepat").first().click();

        // The overlay renders the navigation items immediately.
        await expect(page.getByText("Dasbor").first()).toBeVisible({ timeout: 10_000 });

        await page.keyboard.press("Escape");
        await expect(page.locator(".app-shell").first()).toBeVisible();
    });

    test("backup trigger is disabled without a server and never breaks the shell", async ({ page }) => {
        await openNav(page, "Cadangan & Pulihkan");

        const trigger = page.getByRole("button", { name: /Buat Snapshot Baru/i }).first();
        await expect(trigger).toBeVisible({ timeout: 10_000 });
        // No backend configured: the action is gated instead of silently failing.
        await expect(trigger).toBeDisabled();

        await expect(page.locator(".app-shell").first()).toBeVisible();
        await expect(page.getByRole("button", { name: /Buat Snapshot Baru/i }).first()).toBeVisible();
    });
});

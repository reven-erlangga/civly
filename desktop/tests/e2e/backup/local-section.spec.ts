import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * E2E: "Cadangan & Pulihkan" must stay usable in a plain browser.
 *
 * Regression guard for the local backup section: outside Tauri the local .7z
 * backup cannot run, so the card has to degrade gracefully (disabled buttons +
 * explanatory note) instead of surfacing the old
 * "Cannot read properties of undefined (reading 'invoke')" error.
 *
 * No backend is configured on purpose (`serverUrl` stays unset), which also
 * exercises the "server snapshots disabled" info banner.
 */

const OLD_INVOKE_ERROR = "Cannot read properties of undefined (reading 'invoke')";

test.describe("backup local section (browser build)", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNav(page, "Cadangan & Pulihkan");
        await expect(page.locator(".backup-card")).toBeVisible({ timeout: 10_000 });
    });

    test("shows the local backup card with desktop-only controls disabled", async ({ page }) => {
        const card = page.locator(".backup-card");
        await expect(card).toContainText(/Backup Lokal \(\.7z\)/i);

        await expect(card.getByRole("button", { name: /Backup Sekarang/i })).toBeDisabled();
        await expect(card.getByRole("button", { name: /Restore dari File/i })).toBeDisabled();

        // The note is rendered statically by the card in browser mode.
        await expect(
            page
                .getByText("Backup lokal (.7z) hanya tersedia di aplikasi desktop Civly.")
                .first()
        ).toBeVisible();

        // Local history is empty in the browser (no Tauri filesystem).
        await expect(card).toContainText(/Riwayat Backup/i);
    });

    test("shows the server-not-configured note and no invoke error", async ({ page }) => {
        const note = page.locator(".server-note");
        await expect(note).toBeVisible({ timeout: 10_000 });
        await expect(note).toContainText(/Server belum dikonfigurasi/i);
        await expect(note).toContainText(/Preferensi/i);

        // The browser build used to crash the local card with a Tauri error.
        await expect(page.getByText(OLD_INVOKE_ERROR)).toHaveCount(0);
        await expect(page.getByText(/reading 'invoke'/i)).toHaveCount(0);
        await expect(page.locator(".status-msg.error")).toHaveCount(0);
    });
});

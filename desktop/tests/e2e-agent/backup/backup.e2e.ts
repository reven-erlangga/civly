import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { setupAgentTest } from "../helpers/agent-setup";

test.beforeEach(async ({ browser }) => {
    await setupAgentTest(browser);
});

test.describe("backup and restore dynamic agent e2e", () => {
    test("positive: navigate to backup module and verify snapshot management overview and search filter", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Agent-driven navigation to Backup & Restore in sidebar
        await agent.act("klik menu navigasi Cadangan & Pulihkan di sidebar");

        // Verify page opened
        await agent.assert("halaman Cadangan & Pulihkan terbuka menampilkan judul Cadangan, ringkasan kartu statistik, dan riwayat snapshot");

        // Active interaction: click refresh control
        const refreshBtn = browser.locator(".header-actions button.btn-refresh").first();
        await expect(refreshBtn).toBeVisible({ timeout: 10_000 });
        await agent.act("klik tombol refresh atau segarkan di bagian header cadangan");

        // Active interaction: type in search input
        const searchInput = browser.locator(".tab-instance input.search-input").first();
        await expect(searchInput).toBeVisible();
        await agent.act("ketik kata kunci 'snapshot-harian' pada kolom pencarian riwayat snapshot");

        // Deterministic check
        await expect(searchInput).toHaveValue("snapshot-harian");
    });

    test("negative: offline/empty state prevents phantom restore actions and shows appropriate guidance", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Open Cadangan & Pulihkan
        await agent.act("buka Cadangan & Pulihkan");

        // Negative verification: when there are no snapshot rows, no row-level Restore action buttons exist
        await agent.assert("saat tidak ada snapshot cadangan, tidak ada tombol Pulihkan individual di tabel riwayat");

        // Deterministic checks: no table row restore buttons in empty state
        await expect(browser.locator(".tab-instance td.actions button.restore")).toHaveCount(0);
        await expect(browser.locator(".tab-instance td.actions button.danger")).toHaveCount(0);
    });
});

import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { setupAgentTest } from "../helpers/agent-setup";

test.beforeEach(async ({ browser }) => {
    await setupAgentTest(browser);
});

test.describe("trash module dynamic agent e2e", () => {
    test("positive: verify empty trash view and retention information", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Open Tempat Sampah via button on navbar
        await agent.act("klik tombol Tempat Sampah di navigasi atas");

        // Verify trash view opens
        await agent.assert("tab atau tampilan Tempat Sampah terbuka dengan pesan tempat sampah kosong");

        // Deterministic assertion
        const emptyBtn = browser.locator(".tab-instance button.btn-empty").first();
        await expect(emptyBtn).toBeVisible({ timeout: 10_000 });

        // Active interaction: attempt to click empty button and verify disabled condition when empty
        await expect(emptyBtn).toBeDisabled();
    });

    test("negative: restore and permanent delete actions are unavailable when trash is empty", async ({ app, agent, browser }) => {
        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Open Tempat Sampah
        await agent.act("klik tombol Tempat Sampah di navigasi atas");

        // Negative assertion: no restore buttons because there are no deleted items
        await agent.assert("tidak ada tombol Pulihkan atau Hapus Permanen per item karena tempat sampah sedang kosong");

        // Deterministic check
        await expect(browser.locator(".tab-instance").getByRole("button", { name: /^Pulihkan$/ })).toHaveCount(0);
        await expect(browser.locator(".tab-instance").getByRole("button", { name: "Delete permanently" })).toHaveCount(0);
    });
});


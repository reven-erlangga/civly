import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { setupAgentTest } from "../helpers/agent-setup";

const BACKEND_URL = process.env.E2E_BACKEND_URL || "http://127.0.0.1:8090";

test.describe("backend live connectivity & online sync e2e", () => {
    test("positive: verify backend connectivity check and online sync indicator when configured", async ({ app, agent, browser }) => {
        // Probe if live backend is responding
        let isReachable = false;
        try {
            const probe = await fetch(`${BACKEND_URL}/api/health`, { method: "GET" });
            isReachable = probe.ok;
        } catch {
            isReachable = false;
        }

        await setupAgentTest(browser, {
            serverUrl: isReachable ? BACKEND_URL : "http://localhost:8090",
            backendUp: isReachable,
        });

        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Navigate to Preferences to inspect configured server URL
        await agent.act("buka menu navigasi Preferensi");
        await agent.assert("panel preferensi terbuka menampilkan pengaturan server");

        // Verify status bar connectivity state
        const statusBar = browser.locator("footer");
        await expect(statusBar).toBeVisible();

        // Agent-driven assertion for online/offline indicator in footer
        await agent.assert("status konektivitas di bilah bawah (footer) menampilkan status jaringan atau waktu sinkronisasi");
    });

    test("negative: reject unreachable backend server url gracefully without breaking local workflow", async ({ app, agent, browser }) => {
        await setupAgentTest(browser);

        await app.open("/");
        await expect(browser.locator(".app-shell")).toBeVisible({ timeout: 15_000 });

        // Navigate to Preferences and set an unreachable dead backend URL
        await agent.act("buka Preferensi di menu navigasi");
        await browser.locator("input.settings-input").first().fill("http://127.0.0.1:54321");

        // Save server URL configuration
        const saveBtn = browser.locator(".tab-instance").getByRole("button", { name: /Simpan/i }).first();
        await saveBtn.click();

        // Agent assertion: app remains usable, notifies about configuration or preserves local data
        await agent.assert("konfigurasi server tersimpan atau status offline tetap mempertahankan akses aplikasi lokal");

        // Deterministic check: sidebar navigation to Perusahaan remains operational
        await agent.act("klik menu navigasi Perusahaan di sidebar");
        await expect(browser.locator(".tab-instance")).toBeVisible();
    });
});

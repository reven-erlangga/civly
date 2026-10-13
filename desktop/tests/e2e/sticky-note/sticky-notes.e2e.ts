import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { setupAgentTest } from "../helpers/agent-setup";

test.beforeEach(async ({ browser }) => {
    await setupAgentTest(browser);
});

test.describe("sticky notes dynamic agent e2e", () => {
    test("positive: create sticky note and type message", async ({ app, agent, browser }) => {
        await app.open("/");

        // Agent-driven navigation to sticky notes
        await agent.act("klik menu Catatan Tempel di navigasi atas");

        // Verify canvas opens
        await agent.assert("kanvas catatan tempel terbuka di layar");

        // Add note
        await agent.act("klik tombol Tambah Sticky untuk membuat catatan baru");

        // Assert note exists
        await agent.assert("kartu catatan tempel baru muncul di kanvas");

        // Fill note content
        await agent.act("ketik pesan 'Rapat koordinasi jam 14:00' ke dalam catatan tempel tersebut");

        // Deterministic assertion: textarea has the typed value
        await expect(browser.locator(".tab-instance textarea").first()).toHaveValue("Rapat koordinasi jam 14:00");
    });

    test("negative: prevent empty or phantom sticky note actions", async ({ app, agent, browser }) => {
        await app.open("/");

        // Open Catatan Tempel
        await agent.act("buka menu Catatan Tempel di navigasi");

        // Dynamic assertion: button hapus semua tidak boleh tampil saat tidak ada catatan
        await agent.assert("saat kanvas kosong, tidak ada tombol untuk hapus semua catatan");

        // Deterministic assertion
        await expect(browser.locator(".tab-instance [title*='Hapus Semua Catatan']")).toHaveCount(0);
    });
});

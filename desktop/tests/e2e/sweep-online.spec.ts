import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { prepareApp, waitForShell, openNav } from "./helpers";

const BACKEND = process.env.PHP_BACKEND_URL || "http://127.0.0.1:8090";

/** API key dari env CIVLY_API_KEY, fallback parse app-php/.env lokal. */
function loadApiKey(): string {
    if (process.env.CIVLY_API_KEY) return process.env.CIVLY_API_KEY;
    const envPath = join(process.cwd(), "..", "app-php", ".env");
    if (!existsSync(envPath)) return "";
    const m = readFileSync(envPath, "utf8").match(/^CIVLY_API_KEY\s*=\s*(.+)$/m);
    return m ? m[1].trim() : "";
}
const API_KEY = loadApiKey();
// Header persis fallback desktop (fingerprint.util.ts): invoke Tauri gagal →
// "web-machine-uuid:web-motherboard-uuid:web-cpu-id", sys default = parts[0].
const FP_HEADERS = {
    "Content-Type": "application/json",
    "X-API-Key": API_KEY,
    "X-Machine-UUID": "web-machine-uuid",
    "X-Motherboard-UUID": "web-motherboard-uuid",
    "X-CPU-ID": "web-cpu-id",
    "X-System-UUID": "web-machine-uuid",
    "X-Disk-Serial": "unknown-disk-serial",
    "X-MAC-Address": "00:00:00:00:00:00",
};

async function gql(url: string, query: string, variables: any = {}, headers: any = {}) {
    const res = await fetch(`${url}/graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": API_KEY, ...headers },
        body: JSON.stringify({ query, variables }),
    });
    return res.json();
}

test.describe("sweep online: desktop ↔ PHP", () => {
    test.beforeAll(async () => {
        try {
            const r = await fetch(`${BACKEND}/api/health`);
            if (!r.ok) test.skip(true, "backend PHP tidak hidup");
        } catch {
            test.skip(true, "backend PHP tidak hidup");
        }
    });

    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await page.addInitScript(({ backend, apiKey }: { backend: string; apiKey: string }) => {
            localStorage.setItem("pref_license_tier", "subscription");
            localStorage.setItem("pref_server_url", backend);
            if (apiKey) localStorage.setItem("pref_backend_api_key", apiKey);
        }, { backend: BACKEND, apiKey: API_KEY });
        await waitForShell(page);
    });

    test("semua tab terbuka tanpa error saat online", async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        for (const name of ["Dasbor", "Perusahaan", "Dokumen", "Pengadaan", "Statistik Sistem", "Log Aktivitas", "Cadangan & Pulihkan", "Preferensi"]) {
            await test.step(name, async () => {
                await page.locator("aside .nav-item", { hasText: name }).first().click();
                await expect(page.locator(".tab-instance").last()).toBeVisible({ timeout: 10_000 });
            });
        }
        for (const sel of ['header button[title="Catatan Tempel"]', 'header button[title="Tempat Sampah"]', 'header button[title="Kalender Acara"]']) {
            await page.locator(sel).first().click();
            await expect(page.locator(".tab-instance").last()).toBeVisible({ timeout: 10_000 });
        }
        expect(errors, "nol pageerror saat online").toEqual([]);
    });

    test("sticky note desktop → terbaca backend (setelah reload)", async ({ page }) => {
        // Catatan: edit judul TEPAT setelah quick-add tidak tersinkron
        // (id masih temp- → remote update di-skip, by design local-first).
        // Setelah reload note ber-id real dan edit tersinkron. Test ini
        // memverifikasi kontrak aktual tersebut.
        await page.locator('header button[title="Catatan Tempel"]').first().click();
        const notesTab = page.locator(".tab-instance").last();
        await expect(notesTab).toContainText(/Kanvas Catatan Tempel/, { timeout: 10_000 });
        const before: any = await gql(BACKEND, `{ listStickyNotes(limit: 100) { id } }`, {}, FP_HEADERS);
        const n0 = (before.data?.listStickyNotes ?? []).length;

        await page.getByRole("button", { name: /Tambah Sticky/ }).click();
        const card = page.locator(".tab-instance").last();
        await expect(card.getByPlaceholder("Judul Note...").first()).toBeVisible({ timeout: 10_000 });

        await expect(async () => {
            const j: any = await gql(BACKEND, `{ listStickyNotes(limit: 100) { id } }`, {}, FP_HEADERS);
            expect((j.data?.listStickyNotes ?? []).length).toBeGreaterThan(n0);
        }).toPass({ timeout: 20_000 });

        // reload → edit judul → harus tersinkron ke backend
        const title = `PHP sticky ${Date.now()}`;
        await page.reload();
        await waitForShell(page);
        await page.locator('header button[title="Catatan Tempel"]').first().click();
        const card2 = page.locator(".tab-instance").last();
        await expect(card2.getByPlaceholder("Judul Note...").first()).toBeVisible({ timeout: 10_000 });
        await card2.getByPlaceholder("Judul Note...").first().fill(title);
        await page.locator(".tab-instance").last().click({ position: { x: 10, y: 10 } });

        await expect(async () => {
            const j: any = await gql(BACKEND, `{ listStickyNotes(limit: 100) { id title } }`, {}, FP_HEADERS);
            const titles = (j.data?.listStickyNotes ?? []).map((n: any) => n.title);
            expect(titles).toContain(title);
        }).toPass({ timeout: 20_000 });

        // cleanup
        try {
            const j: any = await gql(BACKEND, `{ listStickyNotes(limit: 100) { id title } }`, {}, FP_HEADERS);
            const hit = (j.data?.listStickyNotes ?? []).find((n: any) => n.title === title);
            if (hit) await gql(BACKEND, `mutation($id: UUID!) { deleteStickyNote(id: $id) }`, { id: hit.id }, FP_HEADERS);
        } catch {
        }
    });

    test("event backend → tampil di kalender desktop", async ({ page }) => {
        const title = `PHP event ${Date.now()}`;
        const today = new Date().toISOString();
        const c = await gql(BACKEND, `mutation($t: DateTime!) { createEvent(input: {title: "${title}", eventDate: $t}) { id } }`, { t: today });
        expect(c.data?.createEvent?.id).toBeTruthy();

        await page.locator('header button[title="Kalender Acara"]').first().click();
        await expect(page.locator(".tab-instance").last()).toContainText(title, { timeout: 20_000 });

        await gql(BACKEND, `mutation($id: UUID!) { deleteEvent(id: $id) }`, { id: c.data.createEvent.id });
    });

    test("trigger backup dari UI → tercatat di backend", async ({ page }) => {
        await openNav(page, "Cadangan & Pulihkan");
        await page.getByRole("button", { name: /Buat Snapshot Baru/ }).click();
        await expect(page.locator(".tab-instance").last()).not.toContainText(/tidak ada cadangan/i, { timeout: 30_000 }).catch(() => {});

        const j = await gql(BACKEND, `{ backups { id filename } }`);
        expect((j.data?.backups ?? []).length).toBeGreaterThan(0);
        const last = j.data.backups[j.data.backups.length - 1];
        await gql(BACKEND, `mutation($id: UUID!) { deleteBackup(id: $id) }`, { id: last.id });
    });
});

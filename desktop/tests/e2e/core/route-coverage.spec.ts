import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, activeTabText } from "../helpers";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

/**
 * Navbar tooltips are pulled straight from the locale file the app itself uses.
 * Hard-coding the literals in this spec proved brittle (an exact-string
 * `getByTitle` match is whitespace-sensitive), so the values are never
 * duplicated by hand here.
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const L = JSON.parse(
    readFileSync(resolve(HERE, "../../../src/lib/locales/id.json"), "utf8")
) as Record<string, string>;
const NAV_TITLE = {
    notes: L["navbar.stickyNotes"],
    trash: L["navbar.recycleBin"],
    events: L["navbar.events"],
    notifications: L["navbar.notifications"],
};

/**
 * Route coverage: every tab in the app is reachable and renders real content.
 *
 * The shell is a tab-driven SPA, so routes are opened by clicking the sidebar /
 * navbar rather than by navigating the URL. Route files are thin adapters: the
 * tab workspace (`WorkspaceArea.svelte`) renders the page component directly,
 * resolved through the navigation registry. This spec walks all 12 surfaces in
 * one pass and fails if any of them is blank, throws, or leaves the app broken.
 *
 * If a page is added or removed, update `SURFACES` — the final test asserts
 * the count so the list can never silently drift from reality.
 */

/** Click a navbar icon by its exact tooltip title. */
async function openNavbarByTitle(page: import("@playwright/test").Page, title: string) {
    await expect(page.getByTitle(title).first()).toBeVisible({ timeout: 15_000 });
    await page.getByTitle(title).first().click();
    await page.waitForTimeout(600);
}

type Surface = {
    /** Stable id, also used as the test title. */
    id: string;
    /** How the surface is opened. */
    open: (page: import("@playwright/test").Page) => Promise<void>;
    /** Must appear in the active tab's text. */
    expect?: RegExp;
    /**
     * Overlays (the notifications panel) are not tabs, so there is no
     * `.tab-instance` text to match — they are asserted via `assert` only.
     */
    overlay?: boolean;
    /** Optional extra check on the active tab. */
    assert?: (page: import("@playwright/test").Page) => Promise<void>;
};

const SURFACES: Surface[] = [
    {
        id: "01 dashboard",
        open: async () => {},
        expect: /pengadaan|perusahaan|ikhtisar|overview/i,
        assert: async (page) => {
            await expect(page.locator(".dashboard-view").first()).toBeVisible();
        },
    },
    {
        id: "02 companies",
        open: (page) => openNav(page, "Perusahaan"),
        expect: /perusahaan|tambah perusahaan|belum ada data|tidak ada data/i,
    },
    {
        id: "03 documents",
        open: (page) => openNav(page, "Dokumen"),
        expect: /dokumen|berkas|file/i,
    },
    {
        id: "04 procurement",
        open: (page) => openNav(page, "Pengadaan"),
        expect: /pengadaan/i,
    },
    {
        id: "05 system stats",
        open: (page) => openNav(page, "Statistik Sistem"),
        expect: /statistik sistem|uji latensi/i,
        assert: async (page) => {
            await expect(
                page.locator(".tab-instance").last().getByRole("button", { name: /Uji Latensi/i }).first()
            ).toBeVisible();
        },
    },
    {
        id: "06 activity logs",
        open: (page) => openNav(page, "Log Aktivitas"),
        expect: /log aktivitas|aktivitas/i,
    },
    {
        id: "07 backup & restore",
        open: (page) => openNav(page, "Cadangan & Pulihkan"),
        expect: /cadangan|snapshot/i,
        assert: async (page) => {
            await expect(page.locator(".tab-instance").last()).toContainText(/total snapshot/i);
        },
    },
    {
        id: "08 preferences",
        open: (page) => openNav(page, "Preferensi"),
        expect: /preferensi|konfigurasi server/i,
    },
    {
        id: "09 sticky notes",
        open: (page) => openNavbarByTitle(page, NAV_TITLE.notes),
        expect: /kanvas catatan tempel/i,
    },
    {
        id: "10 trash",
        open: (page) => openNavbarByTitle(page, NAV_TITLE.trash),
        expect: /tempat sampah/i,
    },
    {
        id: "11 event calendar",
        open: (page) => openNavbarByTitle(page, NAV_TITLE.events),
        expect: /kalender|calendar|\d{4}/i,
        assert: async (page) => {
            await expect(page.locator(".calendar-shell").first()).toBeVisible({ timeout: 15_000 });
        },
    },
    {
        id: "12 notifications panel",
        open: (page) => openNavbarByTitle(page, NAV_TITLE.notifications),
        overlay: true,
        assert: async (page) => {
            await expect(
                page.locator("aside").last().getByRole("heading", { name: /Notifikasi/i }).first()
            ).toBeVisible({ timeout: 15_000 });
        },
    },
];

test.describe("route coverage", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
    });

    for (const surface of SURFACES) {
        test(`${surface.id} opens and renders content`, async ({ page }) => {
            await surface.open(page);

            if (!surface.overlay) {
                // The tab must not be blank.
                const text = await activeTabText(page);
                expect(text.trim().length, `${surface.id} rendered an empty tab`).toBeGreaterThan(0);
                expect(text, `${surface.id} did not match ${surface.expect}`).toMatch(
                    surface.expect!
                );
            }

            if (surface.assert) await surface.assert(page);

            // Opening a surface must never break the shell.
            await expect(page.locator(".app-shell").first()).toBeVisible();
        });
    }

    test("all 12 surfaces stay reachable in a single session", async ({ page }) => {
        // Guards the list itself: if a surface is added or removed, this fails
        // so `SURFACES` is updated in the same commit.
        expect(SURFACES.length).toBe(12);

        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(String(e)));

        for (const surface of SURFACES) {
            await surface.open(page);
            if (surface.assert) await surface.assert(page);
            await expect(page.locator(".app-shell").first()).toBeVisible();
        }

        expect(errors, "no uncaught page errors while walking every surface").toEqual([]);
    });
});
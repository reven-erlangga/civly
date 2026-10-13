import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNavbar, activeTabText } from "../helpers";

/**
 * Feature tests: Sticky Notes (Catatan Tempel) canvas.
 *
 * `navbar-features.spec.ts` only proves the canvas opens. This file exercises
 * the actual note lifecycle: adding a quick note, typing into it, switching
 * colour, and the "delete all" action (which only renders once notes exist).
 */

test.describe("sticky notes canvas", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
        await openNavbar(page, "Catatan Tempel");
    });

    /** Scope every assertion to the active sticky-notes tab. */
    function canvas(page: import("@playwright/test").Page) {
        return page.locator(".tab-instance").last();
    }

    async function addNote(page: import("@playwright/test").Page) {
        await page.getByRole("button", { name: /Tambah Sticky/i }).first().click();
    }

    test("renders the canvas with its header", async ({ page }) => {
        const text = await activeTabText(page);
        expect(text).toContain("kanvas catatan tempel");
        expect(text).toMatch(/bebas geser|tumpuk catatan/i);
        await expect(page.getByRole("button", { name: /Tambah Sticky/i }).first()).toBeVisible();
    });

    test("delete-all is hidden until a note exists, then appears", async ({ page }) => {
        const del = page.getByTitle(/Hapus Semua Catatan/i).first();
        await expect(del).toHaveCount(0);

        await addNote(page);
        await expect(canvas(page).locator("textarea").first()).toBeVisible({ timeout: 10_000 });
        await expect(del).toBeVisible();
    });

    test("adding a note creates an editable card on the canvas", async ({ page }) => {
        const before = await canvas(page).locator("textarea").count();
        await addNote(page);
        await expect(canvas(page).locator("textarea").first()).toBeVisible({ timeout: 10_000 });
        const after = await canvas(page).locator("textarea").count();
        expect(after).toBe(before + 1);
    });

    test("a note accepts typed text", async ({ page }) => {
        await addNote(page);
        const editor = canvas(page).locator("textarea").last();
        await expect(editor).toBeVisible({ timeout: 10_000 });
        await editor.fill("Catatan e2e otomatis");
        await expect(editor).toHaveValue("Catatan e2e otomatis");
    });

    test("colour picker is reachable from a note", async ({ page }) => {
        await addNote(page);
        const picker = canvas(page).getByTitle(/Ganti Warna/i).first();
        await expect(picker).toBeVisible({ timeout: 10_000 });
        await picker.click();
        const swatches = page.locator(".color-picker, [class*='color-picker']").first();
        await expect(swatches).toBeVisible();
        await expect(swatches.locator("button").first()).toBeVisible();
    });

    test("delete-all removes every note it created", async ({ page }) => {
        await addNote(page);
        await addNote(page);
        await expect(canvas(page).locator("textarea").first()).toBeVisible({ timeout: 10_000 });

        await page.getByTitle(/Hapus Semua Catatan/i).first().click();

        await expect(canvas(page).locator("textarea")).toHaveCount(0, { timeout: 10_000 });
        // With no notes left, the action button is hidden again.
        await expect(page.getByTitle(/Hapus Semua Catatan/i).first()).toHaveCount(0);
    });
});
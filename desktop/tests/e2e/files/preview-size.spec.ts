import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * E2E: the document preview must fill the workspace, not collapse to the
 * iframe's default 150px box. Regression guard for the /files preview that
 * rendered inside the padded, auto-height content layout.
 */

test.describe("files preview (browser build)", () => {
    test("PDF preview fills the viewer area next to the comment sidebar", async ({ page }) => {
        test.setTimeout(90_000);
        await prepareApp(page);
        await waitForShell(page);
        await openNav(page, "Dokumen");

        await page.getByRole("button", { name: /Tambah Dokumen/i }).first().click();
        await expect(page.locator('input[type="file"]')).toBeAttached();

        // Minimal valid-enough PDF so the preview takes the remote iframe path.
        await page.locator('input[type="file"]').setInputFiles({
            name: "bukti-e2e.pdf",
            mimeType: "application/pdf",
            buffer: Buffer.from(
                "%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
            ),
        });

        await page.getByRole("button", { name: /Unggah Sekarang/i }).last().click();
        await expect(page.getByText(/bukti-e2e\.pdf/i).first()).toBeVisible({ timeout: 15_000 });

        await page.locator(".doc-card").first().click();
        const frame = page.locator("iframe").first();
        await expect(frame).toBeVisible({ timeout: 15_000 });

        const box = await frame.boundingBox();
        expect(box, "preview iframe has a box").not.toBeNull();
        // The old layout collapsed to the browser default (150px tall, narrow).
        expect(box!.height).toBeGreaterThan(400);
        expect(box!.width).toBeGreaterThan(400);

        // The preview opens in its own tab; the Dokumen list tab stays open.
        await expect(
            page.getByRole("button", { name: /bukti-e2e\.pdf.*Close tab/i }).first(),
        ).toBeVisible();
        await expect(
            page.getByRole("button", { name: /Dokumen.*Close tab/i }).first(),
        ).toBeVisible();

        // Back closes the preview tab and returns to the list.
        await page.getByRole("button", { name: /Kembali/i }).first().click();
        await expect(page.getByRole("button", { name: /Tambah Dokumen/i }).first()).toBeVisible({
            timeout: 10_000,
        });
    });
});

import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * Regression: documents uploaded from a procurement are stored as a data URL in
 * `content` (no `url`). The Dokumen menu dropped that field, so opening the same
 * file showed the synthetic "DOKUMEN LAMPIRAN" page instead of the real PDF.
 */

const PDF_B64 = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
).toString("base64");

const PROC = {
    id: "p-doc-preview",
    code: "PRJ-PDF",
    name: "Pembangunan Jembatan",
    budget: 1000,
    status: "Draft",
    priority: "Medium",
    progress: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
};

const LOCAL_FILES = [
    {
        name: "receipt_794b7dd1-39fc-47e9-9422-482db7bc6db3.pdf",
        size: "1.2 MB",
        type: "PDF",
        uploadedAt: "2026-11-29",
        content: `data:application/pdf;base64,${PDF_B64}`,
    },
];

test.describe("documents page preview", () => {
    test("renders the real PDF for procurement uploads (content only)", async ({ page }) => {
        test.setTimeout(90_000);
        await page.addInitScript(
            (seed) => {
                localStorage.setItem("civly_local_procurements", JSON.stringify(seed.procurement));
                localStorage.setItem(`docs_${seed.procurement[0].id}`, JSON.stringify(seed.files));
            },
            { procurement: [PROC], files: LOCAL_FILES },
        );
        await prepareApp(page);
        await waitForShell(page);

        await openNav(page, "Dokumen");
        const card = page.locator(".doc-card").first();
        await expect(card).toBeVisible({ timeout: 30_000 });
        await card.click();

        const frame = page.locator("iframe").first();
        await expect(frame).toBeVisible({ timeout: 15_000 });
        const src = await frame.getAttribute("src");
        expect(String(src).startsWith("blob:")).toBe(true);

        // The synthetic fallback page must not be what the user sees.
        await expect(page.getByText(/DOKUMEN LAMPIRAN/i)).toHaveCount(0);
    });
});

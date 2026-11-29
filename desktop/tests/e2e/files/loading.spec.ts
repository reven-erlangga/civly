import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * Regression: the Dokumen page could sit on its loading skeleton forever (the
 * local docs of every procurement were read sequentially with no timeout), and
 * any slow refresh replaced documents already on screen with the skeleton.
 */

const PROC = {
    id: "p-docs-load",
    code: "PRJ-DOCS",
    name: "Pengadaan Dokumen",
    budget: 1000,
    status: "Draft",
    priority: "Medium",
    progress: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
};

const DOCS = [
    { id: "d1", name: "satu.pdf", size: "1 KB", type: "PDF", uploadedAt: "2026-11-29" },
    { id: "d2", name: "dua.pdf", size: "1 KB", type: "PDF", uploadedAt: "2026-11-29" },
    { id: "d3", name: "tiga.pdf", size: "1 KB", type: "PDF", uploadedAt: "2026-11-29" },
    { id: "d4", name: "empat.pdf", size: "1 KB", type: "PDF", uploadedAt: "2026-11-29" },
];

test.describe("documents page loading", () => {
    test("shows a shimmer skeleton then always finishes loading", async ({ page }) => {
        test.setTimeout(90_000);
        await page.addInitScript(
            (seed) => {
                localStorage.setItem("civly_local_procurements", JSON.stringify(seed.procurement));
                // Unreachable backend: the page must still settle.
                localStorage.setItem("pref_server_url", "http://127.0.0.1:59999/graphql");
            },
            { procurement: [PROC] },
        );
        await prepareApp(page);
        await waitForShell(page);

        await openNav(page, "Dokumen");
        await expect(page.getByRole("button", { name: /Tambah Dokumen/i }).first()).toBeVisible({
            timeout: 15_000,
        });

        // Loading must end (hard cap 20s) and no spinner may remain.
        await expect(page.locator("[aria-busy='true']")).toHaveCount(0, { timeout: 30_000 });
        await expect(page.getByText(/Memuat/i)).toHaveCount(0);
        await expect(page.locator(".animate-spin")).toHaveCount(0);
    });

    test("existing documents are never replaced by the skeleton", async ({ page }) => {
        test.setTimeout(90_000);
        await page.addInitScript(
            (seed) => {
                localStorage.setItem("civly_local_procurements", JSON.stringify(seed.procurement));
                localStorage.setItem("docs_others", JSON.stringify(seed.docs));
                localStorage.setItem("pref_server_url", "http://127.0.0.1:59999/graphql");
            },
            { procurement: [PROC], docs: DOCS },
        );
        await prepareApp(page);
        await waitForShell(page);

        await openNav(page, "Dokumen");

        // The list wins over any in-flight refresh.
        await expect(page.getByText("empat.pdf").first()).toBeVisible({ timeout: 30_000 });
        await expect(page.locator("[aria-busy='true']")).toHaveCount(0, { timeout: 10_000 });
        await expect(page.getByText(/4 dokumen/i).first()).toBeVisible();
    });
});

import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell } from "../helpers";

/**
 * The command palette must search the local content, not just navigation:
 * companies, procurements, documents and calendar events — and every result must
 * open something real.
 */

const PROC = {
    id: "p-search",
    code: "PRJ-SEARCH",
    name: "Pembangunan Jembatan Cisadane",
    budget: 1000,
    status: "Draft",
    priority: "Medium",
    progress: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
};

const DOCS = [
    {
        id: "d1",
        name: "Survey Lokasi Jembatan.pdf",
        size: "1 KB",
        type: "PDF",
        uploadedAt: "2026-11-29",
        content: "data:application/pdf;base64,JVBERi0xLjQK",
    },
];

const EVENTS = [
    {
        id: "EV-1",
        title: "Rapat Koordinasi Jembatan",
        day: 1,
        month: 12,
        year: 2026,
        startTime: "09:00",
        description: "",
        location: "",
    },
];

async function openPalette(page: import("@playwright/test").Page) {
    await page.keyboard.press("Control+k");
    const input = page.getByPlaceholder(/Ketik untuk mencari/).first();
    await expect(input).toBeVisible({ timeout: 10_000 });
    return input;
}

test.describe("quick search covers all local content", () => {
    test.beforeEach(async ({ page }) => {
        await page.addInitScript(
            (seed) => {
                localStorage.setItem("civly_local_procurements", JSON.stringify(seed.procurement));
                localStorage.setItem("docs_others", JSON.stringify(seed.docs));
                localStorage.setItem(`events_${seed.procurement[0].id}`, JSON.stringify(seed.events));
            },
            { procurement: [PROC], docs: DOCS, events: EVENTS },
        );
        await prepareApp(page);
        await waitForShell(page);
    });

    test("finds documents, procurements and events", async ({ page }) => {
        test.setTimeout(90_000);
        const input = await openPalette(page);
        await input.fill("jembatan");

        await expect(page.getByText(PROC.name).first()).toBeVisible({ timeout: 10_000 });
        await expect(page.getByText("Survey Lokasi Jembatan.pdf").first()).toBeVisible();
        await expect(page.getByText("Rapat Koordinasi Jembatan").first()).toBeVisible();
    });

    test("opens the document preview from the palette", async ({ page }) => {
        test.setTimeout(90_000);
        const input = await openPalette(page);
        await input.fill("survey lokasi");

        const docResult = page.getByText("Survey Lokasi Jembatan.pdf").first();
        await expect(docResult).toBeVisible({ timeout: 10_000 });
        await docResult.click();

        // A preview tab opens with the real file, not a dead end.
        await expect(page.getByText("Survey Lokasi Jembatan.pdf").first()).toBeVisible({
            timeout: 15_000,
        });
        await expect(page.locator("iframe").first()).toBeVisible({ timeout: 15_000 });
    });

    test("results update when the query changes after the first search", async ({ page }) => {
        test.setTimeout(90_000);
        const input = await openPalette(page);
        await input.fill("jembatan");
        await expect(page.getByText("Survey Lokasi Jembatan.pdf").first()).toBeVisible({
            timeout: 10_000,
        });

        // Regression: the debounce effect used to run only once on mount, so
        // later edits kept showing the first query's stale results.
        await input.fill("koordinasi");
        await expect(page.getByText("Rapat Koordinasi Jembatan").first()).toBeVisible({
            timeout: 10_000,
        });
        await expect(page.getByText("Survey Lokasi Jembatan.pdf").first()).toBeHidden();
    });
});

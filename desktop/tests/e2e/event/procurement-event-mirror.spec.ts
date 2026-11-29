import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, openNavbar } from "../helpers";

/**
 * E2E: an event created inside a procurement must show up in the calendar.
 *
 * The procurement detail only stored events locally (never in the events
 * store), so the calendar stayed empty. Now the detail mirrors them on open.
 *
 * Browser build: procurement persistence and the events table both run on the
 * localStorage fallbacks, so the whole flow is observable without Tauri.
 */

const now = new Date();
const YEAR = now.getFullYear();
const MONTH = now.getMonth() + 1;
const TITLE = "Rapat Mirror E2E";

const PROCUREMENT = {
  id: "p-e2e-mirror",
  code: "PROJ-MIRROR",
  name: "Pengadaan Mirror",
  budget: 1000000,
  status: "Draft",
  priority: "Medium",
  progress: 0,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const PROCUREMENT_EVENTS = [
  {
    id: "EV-mirror-1",
    title: TITLE,
    day: 15,
    month: MONTH,
    year: YEAR,
    startTime: "09:00",
    description: "Koordinasi",
    location: "Ruang Rapat",
  },
];

test.describe("procurement event → calendar mirror (browser build)", () => {
    test.beforeEach(async ({ page }) => {
        await page.addInitScript(
            (seed) => {
                localStorage.setItem("civly_local_procurements", JSON.stringify(seed.procurement));
                localStorage.setItem(`events_${seed.procurementId}`, JSON.stringify(seed.events));
                localStorage.removeItem("civly_local_events");
            },
            { procurement: [PROCUREMENT], procurementId: PROCUREMENT.id, events: PROCUREMENT_EVENTS },
        );
        await prepareApp(page);
        await waitForShell(page);
    });

    test("calendar shows the event that lives in the procurement detail", async ({ page }) => {
        test.setTimeout(90_000);

        // Opening the detail triggers the mirror into the events store.
        await openNav(page, "Pengadaan");
        await page.getByText(PROCUREMENT.name).first().click();
        await expect(page.getByText(/Pengadaan Mirror/).first()).toBeVisible({ timeout: 15_000 });
        await page.waitForTimeout(1500);

        const mirrored = await page.evaluate(() => localStorage.getItem("civly_local_events"));
        expect(mirrored ?? "").toContain(TITLE);

        // And it is visible in the event calendar.
        await openNavbar(page, "Kalender Acara");
        await expect(page.getByText(TITLE).first()).toBeVisible({ timeout: 15_000 });
    });
});

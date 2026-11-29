import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * E2E: opening a company from the list must render its detail in a plain
 * browser. Regression guard for "Perusahaan tidak ditemukan" — the detail used
 * to call `invoke("get_company")` only, which does not exist outside Tauri.
 */

const SEED_COMPANY = [
    {
        company: {
            id: "c-e2e-detail",
            name: "PT Detail E2E",
            code: "DE-1",
            status: "active",
            city: "Bandung",
            full_address: "Jl. Uji No. 1",
        },
        locations: [{ id: "1", company_id: "c-e2e-detail", address_line1: "Jl. Uji No. 1", city: "Bandung" }],
        contacts: [{ id: "1", contact_type: "email", value: "halo@detail-e2e.id" }],
    },
];

test.describe("company detail (browser build)", () => {
    test.beforeEach(async ({ page }) => {
        await page.addInitScript((seed) => {
            localStorage.setItem("civly_local_companies", JSON.stringify(seed));
        }, SEED_COMPANY);
        await prepareApp(page);
        await waitForShell(page);
    });

    test("opens the detail instead of showing 'Perusahaan tidak ditemukan'", async ({ page }) => {
        await openNav(page, "Perusahaan");

        await expect(page.getByText("PT Detail E2E").first()).toBeVisible({ timeout: 10_000 });
        await page.getByText("PT Detail E2E").first().click();

        await expect(page.getByText("PT Detail E2E").first()).toBeVisible({ timeout: 10_000 });
        await expect(page.getByText(/Perusahaan tidak ditemukan/i)).toHaveCount(0);
        await expect(page.getByText("halo@detail-e2e.id").first()).toBeVisible({ timeout: 10_000 });
    });
});

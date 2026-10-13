import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNavbar, activeTabText } from "../helpers";

/**
 * Feature tests: Sticky Notes canvas and Trash (opened from the top navbar).
 */

test.describe("navbar-accessed features", () => {
    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        await waitForShell(page);
    });

    test("opens the sticky notes canvas", async ({ page }) => {
        await openNavbar(page, "Catatan Tempel");
        const text = await activeTabText(page);
        expect(text).toContain("kanvas catatan tempel");
    });

    test("opens the trash / recycle bin", async ({ page }) => {
        await openNavbar(page, "Tempat Sampah");
        const text = await activeTabText(page);
        expect(text).toContain("tempat sampah");
    });
});

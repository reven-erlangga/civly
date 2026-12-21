import { test, expect } from "@playwright/test";
import { prepareApp, waitForShell, openNav, openNavbar } from "../helpers";

/**
 * Responsive / layout E2E for the desktop shell.
 *
 * No other spec varies the viewport, yet the shell is explicitly responsive:
 *
 *   - `routes/+layout.svelte` auto-collapses the sidebar below 960px.
 *   - `Sidebar.svelte` shrinks 240px -> 72px at 1100px and hides all text
 *     labels below 960px.
 *   - `WorkspaceArea.svelte` steps `.tab-instance` padding down through
 *     40 / 32 / 24 / 16 / 12px at 1200 / 1024 / 768 / 480px.
 *
 * These tests pin that behaviour at each breakpoint and assert the shell never
 * overflows horizontally.
 */

/** Viewports chosen to sit just inside each documented breakpoint. */
const VIEWPORTS = [
    { name: "wide (1920)", width: 1920, height: 1080, sidebarPx: 240 },
    { name: "desktop (1280)", width: 1280, height: 800, sidebarPx: 240 },
    { name: "laptop-narrow (1000)", width: 1000, height: 800, sidebarPx: 72 },
    { name: "small (800)", width: 800, height: 700, sidebarPx: 72 },
    { name: "mobile (420)", width: 420, height: 780, sidebarPx: 72 },
] as const;

function sidebar(page: import("@playwright/test").Page) {
    return page.locator(".sidebar-wrapper").first();
}

/**
 * Sidebar nav items in DOM order: dashboard, companies, files, procurement,
 * reports, logs, backup, preferences. Below 960px the sidebar auto-collapses
 * and the text label is removed from the DOM, so these must be reached by
 * index rather than by accessible name — see the a11y defect test below.
 */
const NAV_COMPANIES_INDEX = 1;

function navItem(page: import("@playwright/test").Page, index: number) {
    return page.locator(".sidebar-wrapper .nav-item").nth(index);
}

async function openCompanies(page: import("@playwright/test").Page) {
    if ((page.viewportSize()?.width ?? 1280) < 960) {
        await navItem(page, NAV_COMPANIES_INDEX).click();
    } else {
        await openNav(page, "Perusahaan");
    }
    await page.waitForTimeout(500);
}

function tabPadding(page: import("@playwright/test").Page) {
    return page.evaluate(() => {
        const el = document.querySelector<HTMLElement>(".tab-instance");
        return el ? parseFloat(getComputedStyle(el).paddingTop) : NaN;
    });
}

test.describe("responsive shell", () => {
    for (const vp of VIEWPORTS) {
        test(`shell renders without horizontal overflow at ${vp.name}`, async ({ page }) => {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await prepareApp(page);
            await waitForShell(page);

            await expect(page.locator(".app-shell").first()).toBeVisible();

            // No element may push the document wider than the viewport.
            const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth - document.documentElement.clientWidth
            );
            expect(
                overflow,
                `document scrolls ${overflow}px horizontally at ${vp.width}px wide`
            ).toBeLessThanOrEqual(1);
        });

        test(`sidebar auto-compacts correctly at ${vp.name}`, async ({ page }) => {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await prepareApp(page);
            await waitForShell(page);

            await expect(sidebar(page)).toBeVisible();
            const width = await sidebar(page).evaluate((el) => el.getBoundingClientRect().width);

            if (vp.width < 960) {
                // `isSidebarCollapsed` is forced true below 960px.
                await expect(sidebar(page)).toHaveClass(/collapsed/);
                expect(width).toBeLessThan(100);
                // Text labels must be hidden, not clipped.
                await expect(sidebar(page).locator(".item-name").first()).toBeHidden();
            } else {
                expect(width).toBeGreaterThanOrEqual(150);
            }
        });

        test(`feature tabs remain reachable at ${vp.name}`, async ({ page }) => {
            await page.setViewportSize({ width: vp.width, height: vp.height });
            await prepareApp(page);
            await waitForShell(page);

            await openCompanies(page);
            await expect(page.locator(".tab-instance").last()).toContainText(/perusahaan/i, {
                timeout: 15_000,
            });
        });
    }

    test("tab content padding shrinks across breakpoints", async ({ page }) => {
        await prepareApp(page);

        // 1280px -> 40px (base)
        await page.setViewportSize({ width: 1280, height: 800 });
        await waitForShell(page);
        const wide = await tabPadding(page);

        // 1024px -> 24px
        await page.setViewportSize({ width: 1024, height: 800 });
        await page.waitForTimeout(400);
        const mid = await tabPadding(page);

        // 480px -> 12px
        await page.setViewportSize({ width: 480, height: 780 });
        await page.waitForTimeout(400);
        const narrow = await tabPadding(page);

        expect(wide).toBe(40);
        expect(mid).toBe(24);
        expect(narrow).toBe(12);
        expect(mid).toBeLessThan(wide);
        expect(narrow).toBeLessThan(mid);
    });

    test("sidebar collapse is driven by width and the native menu, not an in-app button", async ({ page }) => {
        // `+layout.svelte` only toggles the sidebar from the Tauri native menu
        // event `menu:toggle-sidebar`, so the browser build can only exercise
        // the automatic width-driven collapse.
        await page.setViewportSize({ width: 1280, height: 800 });
        await prepareApp(page);
        await waitForShell(page);
        await expect(sidebar(page)).not.toHaveClass(/collapsed/);

        // Crossing the 960px breakpoint collapses it.
        await page.setViewportSize({ width: 900, height: 800 });
        await page.waitForTimeout(500);
        await expect(sidebar(page)).toHaveClass(/collapsed/);

        // Going back above the breakpoint expands it again.
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.waitForTimeout(500);
        await expect(sidebar(page)).not.toHaveClass(/collapsed/);
    });

    /**
     * The visual label is dropped when collapsed, but every nav button keeps
     * its accessible name via `aria-label`/`title` for assistive tech.
     */
    test("collapsed sidebar nav buttons keep an accessible name", async ({ page }) => {
        await page.setViewportSize({ width: 420, height: 780 });
        await prepareApp(page);
        await waitForShell(page);

        await expect(sidebar(page)).toHaveClass(/collapsed/);
        // The visual label is gone…
        await expect(sidebar(page).locator(".item-name")).toHaveCount(0);

        // …but the name is still exposed to assistive tech and as a tooltip.
        const names = await navItem(page, NAV_COMPANIES_INDEX).evaluate((el) => {
            const el_ = el as HTMLElement;
            return {
                text: (el_.innerText || "").trim(),
                ariaLabel: el_.getAttribute("aria-label"),
                title: el_.getAttribute("title"),
            };
        });
        expect(names.text).toBe("");
        expect(names.ariaLabel).toBe("Perusahaan");
        expect(names.title).toBe("Perusahaan");
        await expect(
            sidebar(page).getByRole("button", { name: "Perusahaan" }).first(),
        ).toBeVisible();
    });

    test("wizard modal fits inside a narrow viewport", async ({ page }) => {
        await page.setViewportSize({ width: 420, height: 780 });
        await prepareApp(page);
        await waitForShell(page);

        await openCompanies(page);
        await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 15_000 });

        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, "the wizard must not cause horizontal scroll").toBeLessThanOrEqual(1);
    });

    test("notifications panel stays within a narrow viewport", async ({ page }) => {
        await page.setViewportSize({ width: 420, height: 780 });
        await prepareApp(page);
        await waitForShell(page);

        await page.locator("button[title='Notifikasi']").first().click();
        const panel = page.locator("aside").last();
        await expect(panel.getByRole("heading", { name: /Notifikasi/i }).first()).toBeVisible({
            timeout: 15_000,
        });

        const box = await panel.boundingBox();
        if (box) {
            expect(box.width).toBeLessThanOrEqual(420);
            expect(box.x + box.width).toBeLessThanOrEqual(421);
        }
    });

    test("navbar shortcuts still work at mobile width", async ({ page }) => {
        await page.setViewportSize({ width: 420, height: 780 });
        await prepareApp(page);
        await waitForShell(page);

        await openNavbar(page, "Catatan Tempel");
        await expect(page.locator(".tab-instance").last()).toContainText(/kanvas catatan tempel/i, {
            timeout: 15_000,
        });
    });
});
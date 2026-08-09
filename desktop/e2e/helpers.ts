import { expect, type Page } from "@playwright/test";

/**
 * Shared helpers for feature/E2E tests.
 *
 * The app is a tab-driven SPA. Navigation happens by clicking sidebar items
 * (which open tabs), not by changing the URL. These helpers prepare a clean,
 * offline-friendly app state and drive that tab navigation.
 */

/**
 * Prepare the app: skip the setup wizard and the first-run permission gate so
 * the main shell is interactable. Also force Indonesian (the default UI
 * language) so selectors are deterministic.
 */
export async function prepareApp(page: Page): Promise<void> {
    await page.addInitScript(() => {
        localStorage.setItem("pref_wizard_done", "1");
        localStorage.setItem("pref_permission_notifications_decision", "false");
        localStorage.setItem("pref_permission_microphone_decision", "false");
        localStorage.setItem("pref_language", "id");
    });
}

/**
 * Wait for the app shell to finish booting (splash → main shell).
 */
export async function waitForShell(page: Page): Promise<void> {
    await page.goto("/");
    await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 30_000 });
    // Give onMount data-loaders a moment so empty/loaded states settle.
    await page.waitForTimeout(600);
}

/**
 * Open a sidebar tab by its visible label (Indonesian).
 */
export async function openNav(page: Page, label: string): Promise<void> {
    await page.getByRole("button", { name: new RegExp(label) }).first().click();
    await page.waitForTimeout(500);
}

/**
 * Open a feature accessed via the top navbar (icon buttons, no text label) by
 * its tooltip title. E.g. "Kalender Acara", "Catatan Tempel", "Tempat Sampah".
 */
export async function openNavbar(page: Page, title: string): Promise<void> {
    await page.getByTitle(title).first().click();
    await page.waitForTimeout(500);
}

/**
 * Return the text of the last (active) tab instance.
 */
export async function activeTabText(page: Page): Promise<string> {
    return (await page.locator(".tab-instance").last().innerText()).toLowerCase();
}

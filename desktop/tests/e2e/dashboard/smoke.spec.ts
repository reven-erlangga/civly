import { test, expect } from "@playwright/test";

/**
 * Smoke test: the app boots, shows the splash screen, then renders the main
 * app shell (offline-first, no backend required).
 *
 * Boot is now gated: the shell is only mounted after the splash AND the
 * first-run onboarding (wizard → permission gate) have both resolved. So a
 * returning user must pre-seed all three flags, otherwise the shell stays
 * withheld behind an onboarding step.
 */

async function prepareApp(page: import("@playwright/test").Page) {
    // Mark onboarding as complete so neither the wizard nor the permission
    // gate holds the shell back.
    await page.addInitScript(() => {
        localStorage.setItem("pref_wizard_done", "1");
        localStorage.setItem("pref_permission_notifications_decision", "false");
        localStorage.setItem("pref_permission_microphone_decision", "false");
    });
}

test("app boots and shows the main shell", async ({ page }) => {
    await prepareApp(page);
    await page.goto("/");

    // The splash screen appears first (Civly branding).
    await expect(page.getByText("CIVLY").first()).toBeVisible({ timeout: 15_000 });

    // After the bootstrap finishes, the main app shell renders.
    await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
});

test("dashboard shows the overview heading", async ({ page }) => {
    await prepareApp(page);
    await page.goto("/");

    // Wait for splash to finish and the dashboard to render.
    await expect(page.locator(".dashboard-view").first()).toBeVisible({ timeout: 20_000 });
    // Heading is localized (id: "Ikhtisar", en: "Overview").
    await expect(page.getByRole("heading", { name: /overview|ikhtisar/i }).first()).toBeVisible();
});

test("first-run shows the setup wizard", async ({ page }) => {
    // Do NOT set wizard-done → wizard should appear after splash.
    await page.goto("/");

    await expect(page.locator(".wizard-overlay")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Civly").first()).toBeVisible();
});

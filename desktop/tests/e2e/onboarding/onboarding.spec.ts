import { test, expect } from "@playwright/test";

/**
 * E2E: first-run onboarding sequence.
 *
 * On a fresh install three things want to open at once:
 *   1. the setup wizard (`pref_wizard_done` unset)
 *   2. the permission gate (`notification`/`microphone` decision still null)
 *   3. the server config gate (hard-disabled in `uiState.load()`)
 *
 * This spec boots WITHOUT `prepareApp()` so nothing is pre-seeded, then walks
 * the wizard to completion and asserts the permission gate only appears
 * afterwards — never stacked underneath the wizard.
 *
 * The wizard overlay has `z-index: 2000000` and the gate backdrop `999999`, so
 * a regression would show the gate's 720px edges peeking out from behind the
 * narrower wizard panel.
 */

/**
 * Boot with a genuinely empty state — no `prepareApp()`.
 *
 * Waits for the wizard rather than the shell: since the boot sequence was
 * changed to reveal the main app only after onboarding, `.app-shell` must not
 * exist yet at this point.
 */
async function bootFresh(page: import("@playwright/test").Page) {
    await page.addInitScript(() => {
        // Leave onboarding state empty; skip nothing else.
        localStorage.removeItem("pref_wizard_done");
        localStorage.removeItem("pref_permission_notifications_decision");
        localStorage.removeItem("pref_permission_microphone_decision");
        localStorage.removeItem("pref_language");
    });
    await page.goto("/");
    await wizard(page).waitFor({ state: "visible", timeout: 30_000 });
}

function wizard(page: import("@playwright/test").Page) {
    return page.locator(".wizard-overlay");
}

/**
 * Match the gate backdrop in either language (the wizard can set English).
 * Selected by its z-index class plus content — the backdrop colour class
 * changed to `bg-[var(--bg-app)]`, so keying on a colour class is brittle.
 */
function permissionGate(page: import("@playwright/test").Page) {
    return page
        .locator("div.z-\\[999999\\]")
        .filter({ hasText: /Mikrofon|Notifikasi|Microphone|Notifications/i });
}

/**
 * Drive the 3-step wizard: language -> layout/font -> server -> finish.
 *
 * `lang` matters because picking a language re-renders the wizard immediately,
 * so the button labels change too.
 */
async function completeWizard(
    page: import("@playwright/test").Page,
    lang: "id" | "en" = "id"
) {
    await wizard(page).waitFor({ state: "visible", timeout: 20_000 });

    const next = lang === "en" ? /Next/i : /Lanjut/i;
    const finish = lang === "en" ? /Finish|Done/i : /Selesai/i;

    // Step 0 — language
    await page.getByRole("button", { name: next }).last().click();

    // Step 1 — layout & font size
    await page.getByRole("button", { name: next }).last().click();

    // Step 2 — server (optional, left empty) -> finish
    await page.getByRole("button", { name: finish }).last().click();
    await wizard(page).waitFor({ state: "detached", timeout: 20_000 });
}

test.describe("first-run onboarding sequence", () => {
    test("the wizard owns the screen — no dashboard and no gate behind it", async ({ page }) => {
        await bootFresh(page);

        await expect(wizard(page)).toBeVisible();
        // The main app must not be mounted behind the wizard.
        await expect(page.locator(".app-shell")).toHaveCount(0);
        // And nothing else is layered underneath.
        await expect(permissionGate(page)).toHaveCount(0);
        await expect(page.locator(".sidebar-wrapper")).toHaveCount(0);
    });

    test("the splash screen is gone once the wizard takes over", async ({ page }) => {
        await bootFresh(page);
        // `.splash` must have been removed — it sits at z-index 9999999 and
        // would otherwise swallow the wizard (which is 2000000).
        await expect(page.locator(".splash")).toHaveCount(0);
        await expect(wizard(page)).toBeVisible();
    });

    test("the permission gate still does not appear while the wizard is open", async ({ page }) => {
        await bootFresh(page);

        // Walk every step and re-check after each transition.
        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await expect(permissionGate(page)).toHaveCount(0);
        await expect(page.locator(".app-shell")).toHaveCount(0);

        await page.getByRole("button", { name: /Lanjut/i }).last().click();
        await expect(permissionGate(page)).toHaveCount(0);
        await expect(page.locator(".app-shell")).toHaveCount(0);
    });

    test("completing the wizard shows the gate next, still without the shell", async ({ page }) => {
        await bootFresh(page);
        await completeWizard(page);

        const gate = permissionGate(page);
        await expect(gate).toBeVisible({ timeout: 20_000 });
        // Sequential: gate replaces the wizard, dashboard is still withheld.
        expect(await wizard(page).count()).toBe(0);
        await expect(page.locator(".app-shell")).toHaveCount(0);
    });

    test("the gate disappears once both permissions are decided", async ({ page }) => {
        await bootFresh(page);
        await completeWizard(page);

        const gate = permissionGate(page);
        await expect(gate).toBeVisible({ timeout: 20_000 });
        // Let the mount transition (scale 0.96 → 1) settle so the rows stop
        // moving and the clicks are not treated as unstable.
        await page.waitForTimeout(500);

        // One "Tolak" per row (Mikrofon + Notifikasi). Denying is purely local
        // state — no Tauri IPC — so this works in a plain browser. Each row
        // disables its buttons once that decision is recorded.
        const denyButtons = gate.locator("button").filter({ hasText: /^Tolak$/ });
        expect(await denyButtons.count()).toBe(2);

        for (const idx of [0, 1]) {
            const btn = denyButtons.nth(idx);
            if (await btn.isEnabled()) {
                await expect(btn).toBeEnabled();
                await btn.click();
                await page.waitForTimeout(400);
            }
        }

        await expect(gate).toHaveCount(0, { timeout: 15_000 });
        // Decisions must have been persisted for the next boot.
        expect(
            await page.evaluate(() => localStorage.getItem("pref_permission_microphone_decision"))
        ).toBe("false");
        expect(
            await page.evaluate(() =>
                localStorage.getItem("pref_permission_notifications_decision")
            )
        ).toBe("false");
    });

    test("only after the last onboarding step does the main app mount", async ({ page }) => {
        await bootFresh(page);
        await completeWizard(page);

        const gate = permissionGate(page);
        await expect(gate).toBeVisible({ timeout: 20_000 });
        await page.waitForTimeout(500);
        for (const idx of [0, 1]) {
            const btn = gate.locator("button").filter({ hasText: /^Tolak$/ }).nth(idx);
            if (await btn.isEnabled()) await btn.click();
            await page.waitForTimeout(400);
        }

        // Only now does the shell appear.
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
        await expect(page.locator(".sidebar-wrapper").first()).toBeVisible();
        await expect(page.locator(".wizard-overlay")).toHaveCount(0);
        await expect(gate).toHaveCount(0);
    });

    test("the language chosen in the wizard is already applied when the app mounts", async ({ page }) => {
        await bootFresh(page);

        // Pick English on step 0 before finishing — the wizard re-renders in
        // English immediately, so the remaining labels are English too.
        await page.getByRole("button", { name: /English/ }).first().click();
        await completeWizard(page, "en");

        const gate = permissionGate(page);
        await expect(gate).toBeVisible({ timeout: 20_000 });
        await page.waitForTimeout(500);
        for (const idx of [0, 1]) {
            const btn = gate.locator("button").filter({ hasText: /Deny/ }).nth(idx);
            if (await btn.isEnabled()) await btn.click();
            await page.waitForTimeout(400);
        }

        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 20_000 });
        // The shell must already be in English — no post-mount correction.
        expect(await page.evaluate(() => localStorage.getItem("pref_language"))).toBe("en");
        await expect(page.locator(".app-shell")).toContainText(/companies|statistics system/i, {
            timeout: 15_000,
        });
    });

    test("the wizard is skipped entirely once pref_wizard_done is set", async ({ page }) => {
        // This is the normal returning-user path, and what every other spec
        // in `e2e/` exercises via `prepareApp()`.
        await page.addInitScript(() => {
            localStorage.setItem("pref_wizard_done", "1");
            localStorage.setItem("pref_permission_notifications_decision", "false");
            localStorage.setItem("pref_permission_microphone_decision", "false");
            localStorage.setItem("pref_language", "id");
        });
        await page.goto("/");
        await expect(page.locator(".app-shell").first()).toBeVisible({ timeout: 30_000 });
        await expect(wizard(page)).toHaveCount(0);
        await expect(permissionGate(page)).toHaveCount(0);
    });
});
import { test, expect } from "@playwright/test";

/**
 * E2E: overlay backdrop + theme consistency for the pre-shell screens.
 *
 * The setup wizard and the permission gate are full-screen takeover surfaces
 * (the app shell is not mounted behind them), so their backdrop must be the
 * app's own surface colour — not a hard-coded black scrim. They also render
 * outside `.app-shell`, which is what carries `data-theme`, so each has to set
 * it itself or they silently fall back to the light palette.
 */

/** Boot straight into the wizard with a clean onboarding state. */
async function bootWizard(page: import("@playwright/test").Page, theme?: "light" | "dark") {
    await page.addInitScript((t) => {
        localStorage.removeItem("pref_wizard_done");
        localStorage.removeItem("pref_permission_notifications_decision");
        localStorage.removeItem("pref_permission_microphone_decision");
        if (t) localStorage.setItem("theme", t);
        else localStorage.removeItem("theme");
    }, theme ?? null);
    await page.goto("/");
    await page.locator(".wizard-overlay").waitFor({ state: "visible", timeout: 30_000 });
}

/** Advance the wizard so the permission gate takes over. */
async function reachGate(page: import("@playwright/test").Page) {
    await page.locator(".wizard-overlay button").filter({ hasText: /Lanjut/ }).last().click();
    await page.locator(".wizard-overlay button").filter({ hasText: /Lanjut/ }).last().click();
    await page.locator(".wizard-overlay button").filter({ hasText: /Selesai/ }).last().click();
    await expect(page.locator(".wizard-overlay")).toHaveCount(0, { timeout: 20_000 });
}

/** Resolved colours of every overlay backdrop, in CSS rgb()/rgba() form. */
async function backdrops(page: import("@playwright/test").Page) {
    return page.evaluate(() => {
        // Normalise both `rgb()` / `rgba()` and `#hex` tokens to "r,g,b".
        const rgb = (c: string) => {
            const hex = c.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
            if (hex) {
                const h = hex[1].length === 3 ? [...hex[1]].map((x) => x + x).join("") : hex[1];
                return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
            }
            const m = c.match(/[\d.]+/g);
            return m ? m.slice(0, 3).map(Number).join(",") : c;
        };
        const wizard = document.querySelector(".wizard-overlay") as HTMLElement | null;
        const gate = document.querySelector("div.z-\\[999999\\]") as HTMLElement | null;
        return {
            body: rgb(getComputedStyle(document.body).backgroundColor),
            bgApp: rgb(
                getComputedStyle(document.documentElement)
                    .getPropertyValue("--bg-app")
                    .trim()
            ),
            wizard: wizard ? rgb(getComputedStyle(wizard).backgroundColor) : null,
            gate: gate ? rgb(getComputedStyle(gate).backgroundColor) : null,
            wizardTheme: wizard?.getAttribute("data-theme") ?? null,
            gateTheme: gate?.getAttribute("data-theme") ?? null,
        };
    });
}

test.describe("overlay backdrop consistency", () => {
    for (const theme of ["light", "dark"] as const) {
        test(`the wizard backdrop matches the app surface in ${theme} theme`, async ({ page }) => {
            await bootWizard(page, theme);
            const c = await backdrops(page);

            expect(c.bgApp, `${theme}: --bg-app should be defined`).toMatch(/^\d+,\d+,\d+$/);
            expect(
                c.wizard,
                `${theme}: wizard backdrop ${c.wizard} must equal --bg-app ${c.bgApp}`
            ).toBe(c.bgApp);
            expect(
                c.body,
                `${theme}: body ${c.body} must equal the wizard backdrop ${c.wizard}`
            ).toBe(c.wizard);
            expect(c.wizardTheme, "the wizard must carry data-theme").toBe(theme);
        });

        test(`the permission gate backdrop matches the app surface in ${theme} theme`, async ({
            page,
        }) => {
            await bootWizard(page, theme);
            await reachGate(page);
            const c = await backdrops(page);

            expect(c.gate, `${theme}: gate backdrop must exist`).not.toBeNull();
            expect(c.gate, `${theme}: gate ${c.gate} must equal --bg-app ${c.bgApp}`).toBe(
                c.bgApp
            );
            expect(c.gateTheme, "the gate must carry data-theme").toBe(theme);
        });

        test(`the wizard panel uses the ${theme} palette`, async ({ page }) => {
            await bootWizard(page, theme);
            const panel = await page
                .locator(".wizard-panel")
                .first()
                .evaluate((el) => getComputedStyle(el).backgroundColor);

            // Light panels are near-white; dark panels are the dark glass token.
            const nums = (panel.match(/[\d.]+/g) ?? []).map(Number);
            const luminance = (nums[0] + nums[1] + nums[2]) / 3;
            if (theme === "light") {
                expect(luminance, `light panel should be bright, got ${panel}`).toBeGreaterThan(
                    180
                );
            } else {
                expect(
                    luminance,
                    `dark panel should be dark, got ${panel} — the overlay lost data-theme`
                ).toBeLessThan(120);
            }
        });
    }

    test("the wizard and the gate never use different scrim opacities", async ({ page }) => {
        // Regression guard: the two backdrops used to be rgba(0,0,0,0.6) and
        // rgba(0,0,0,0.5) respectively, which read as two different greys.
        await bootWizard(page, "light");
        const wizard = (await backdrops(page)).wizard;

        await reachGate(page);
        const gate = (await backdrops(page)).gate;

        expect(gate).toBe(wizard);
    });
});
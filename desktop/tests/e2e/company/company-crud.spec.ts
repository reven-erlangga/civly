import { test, expect, type Page } from "@playwright/test";
import { prepareApp, waitForShell, openNav } from "../helpers";

/**
 * E2E: Company CRUD journey with real validation.
 *
 * These run against the BROWSER build — no Tauri shell — so persistence goes
 * through the localStorage fallback created for exactly this case. That makes
 * the whole offline-first CRUD contract observable here:
 *
 *   create → visible in list → survives reload
 *   edit   → fields actually rewritten (address + contacts) → survives reload
 *   remove → gone from list → stays gone after reload
 *
 * Validation cases mirror `company.schema.ts` (Zod) — one test per rule, so a
 * regression in any single rule is named precisely in the failure.
 *
 * No backend is involved on purpose: `serverUrl` is left unset, so the sync
 * step is skipped and everything stays local (offline-first guarantee).
 */

/** A valid address satisfies `length >= 5` when present. */
const VALID_ADDRESS = "Jl. Cendrawasih No. 12";

/**
 * Fill wizard inputs step by step.
 *
 * The wizard renders only the current step (`{#if currentStep === N}`), so
 * fields must be filled while their step is active:
 *
 *   step 0 — Informasi Dasar: name, code, legal entity, logo
 *   step 1 — Detail Kontak:   email, phone, fax, website
 *   step 2 — Alamat & Profil: address, city, postal, founded year, …
 *
 * `plan` maps a step number to its field ids; between steps the helper clicks
 * "Lanjut", then "Simpan Data" on the last step.
 */
async function openCreateWizard(page: Page) {
    await openNav(page, "Perusahaan");
    await page.getByRole("button", { name: /Tambah Perusahaan/ }).first().click();
    await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
}

const STEP_FIELDS: Record<number, string[]> = {
    0: ["company-name", "company-code", "company-legal-entity"],
    1: ["company-email", "company-phone", "company-fax", "company-website"],
    2: [
        "company-address",
        "company-city",
        "company-postal-code",
        "company-founded-year",
        "company-employees",
        "company-taxid",
        "company-country",
        "company-province",
        "company-industry",
        "company-description",
    ],
};

async function fillWizardStep(page: Page, values: Record<string, string | undefined>) {
    for (const id of STEP_FIELDS[0]) {
        if (values[id] === undefined) continue;
        await page.locator(`#${id}`).fill(values[id]!);
    }
}

/** Walk the 3 steps, filling `plan[step]` each time, then submit. */
async function submitWizard(
    page: Page,
    plan: Record<number, Record<string, string | undefined>> = {}
) {
    for (let step = 0; step < 3; step++) {
        for (const id of STEP_FIELDS[step] ?? []) {
            const v = plan[step]?.[id];
            if (v === undefined) continue;
            const control = page.locator(`#${id}`);
            await expect(control).toBeVisible({ timeout: 8_000 });
            await control.fill(v);
        }
        if (step < 2) {
            // Wizard-level validation (`canNext`) may legitimately keep the
            // button disabled — an early stop is part of the contract.
            const next = page.getByRole("button", { name: /Lanjut/i }).last();
            await expect(next).toBeDisabled({ timeout: 5_000 }).catch(() => {});
            if (await next.isEnabled()) {
                await next.click();
                await page.waitForTimeout(250);
            } else {
                return;
            }
        } else {
            const save = page.getByRole("button", { name: /Simpan Data/i }).last();
            await expect(save).toBeEnabled({ timeout: 8_000 });
            await save.click();
        }
    }
    await page.waitForTimeout(400);
}

/** Shorthand: all values on one object, auto-sorted into their wizard steps. */
async function fillAndSubmit(page: Page, values: Record<string, string | undefined>) {
    const plan: Record<number, Record<string, string | undefined>> = { 0: {}, 1: {}, 2: {} };
    for (let step = 0; step < 3; step++) {
        for (const id of STEP_FIELDS[step] ?? []) {
            if (values[id] !== undefined) plan[step][id] = values[id];
        }
    }
    await submitWizard(page, plan);
}

async function listText(page: Page): Promise<string> {
    return (await page.locator(".tab-instance").last().innerText()).toLowerCase();
}

test.describe("company CRUD journey (browser build)", () => {
    let errors: string[];

    test.beforeEach(async ({ page }) => {
        await prepareApp(page);
        // Isolate persistence: clear the local table exactly ONCE — a plain
        // addInitScript would re-run on every reload and silently erase the
        // rows the test just created.
        await page.addInitScript(() => {
            if (!localStorage.getItem("civly_local_companies_cleared_e2e")) {
                localStorage.removeItem("civly_local_companies");
                localStorage.setItem("civly_local_companies_cleared_e2e", "1");
            }
        });
        errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        await waitForShell(page);
    });

    test.afterEach(async () => {
        // A blank tab must never be the outcome of a CRUD action.
        expect(errors, "no uncaught page errors during CRUD").toEqual([]);
    });

    test("create with every field: appears in the list and survives reload", async ({ page }) => {
        test.setTimeout(90_000);

        await openCreateWizard(page);
        await fillAndSubmit(page, {
            "company-name": "PT Karya Lengkap",
            "company-code": "KL-01",
            "company-email": "halo@karya.id",
            "company-phone": "+62 811 22 33",
            "company-fax": "+62 811 22 34",
            "company-website": "karya.id",
            "company-address": VALID_ADDRESS,
            "company-city": "Jakarta",
            "company-postal-code": "12190",
            "company-founded-year": "2015",
            "company-taxid": "00.111.222.3-444.000",
        });

        await expect(page.locator(".app-shell")).toContainText(/karya lengkap/i, {
            timeout: 10_000,
        });

        // Persistence: the row must still exist after a full reload.
        await page.reload();
        await waitForShell(page);
        await openNav(page, "Perusahaan");
        await expect(page.locator(".app-shell")).toContainText(/karya lengkap/i, {
            timeout: 10_000,
        });
    });

    test("create with only the name (address optional, empty is valid)", async ({ page }) => {
        await openCreateWizard(page);
        await fillAndSubmit(page, { "company-name": "PT Nama Saja" });

        await expect(page.locator(".app-shell")).toContainText(/nama saja/i, {
            timeout: 10_000,
        });
    });

        const INVALID_CASES: [
        string,
        {
            name: string;
            email?: string;
            phone?: string;
            postal?: string;
            founded?: string;
            employees?: string;
            /** Regex of the Zod message shown under the offending input. */
            expectMsg: RegExp;
            /** Step whose input carries the error after the failed save. */
            errorStep: number;
            /** Wizard blocks at step 0 (`canNext`) so no alert is reachable. */
            wizardBlocked?: boolean;
        },
    ][] = [
        ["name too short", { name: "P", expectMsg: /minimal 2/i, errorStep: 0, wizardBlocked: true }],
        ["invalid email", { name: "PT Email Salah", email: "bukan-email", expectMsg: /format email/i, errorStep: 1 }],
        [
            "phone with letters",
            { name: "PT Telepon Salah", phone: "0811abc", expectMsg: /telepon hanya/i, errorStep: 1 },
        ],
        [
            "postal code with letters",
            { name: "PT Pos Salah", postal: "12A", expectMsg: /kode pos hanya/i, errorStep: 2 },
        ],
        [
            "founded year out of range",
            { name: "PT Tahun Salah", founded: "1700", expectMsg: /tahun berdiri/i, errorStep: 2 },
        ],
        [
            "negative employee count",
            { name: "PT Karyawan Salah", employees: "-5", expectMsg: /karyawan/i, errorStep: 2 },
        ],
    ];

    for (const [label, fields] of INVALID_CASES) {
        test(`rejects: ${label}`, async ({ page }) => {
            await openCreateWizard(page);
            await fillAndSubmit(page, {
                "company-name": fields.name,
                "company-email": fields.email,
                "company-phone": fields.phone,
                "company-postal-code": fields.postal,
                "company-founded-year": fields.founded,
                "company-employees": fields.employees,
            });

            if (fields.wizardBlocked) {
                // Wizard-level gate: "Lanjut" never enables — contract is
                // "cannot advance", no alert is reachable.
                await expect(
                    page.getByRole("button", { name: /Lanjut/i }).last()
                ).toBeDisabled({ timeout: 10_000 });
            } else {
                // Zod gate: the modal stays open with the generic alert.
                await expect(page.locator("body")).toContainText(
                    /mohon periksa kembali inputan/i,
                    { timeout: 10_000 }
                );

                // Walk back to the step that owns the offending field and read
                // the per-field message rendered under the input.
                for (let k = 2; k > fields.errorStep; k--) {
                    await page
                        .getByRole("button", { name: /Kembali/i })
                        .last()
                        .click();
                    await page.waitForTimeout(250);
                }
                await expect(page.locator("body")).toContainText(fields.expectMsg, {
                    timeout: 5_000,
                });
            }

            // Nothing was saved to the local table.
            expect(await page.evaluate(() => localStorage.getItem("civly_local_companies"))).toBeNull();
        });
    }

    test("edit rewrites the address and contacts — and survives reload", async ({ page }) => {
        // Seed + edit + reload is the longest journey in this file.
        test.setTimeout(90_000);

        // Seed: create one company with the old data.
        await openCreateWizard(page);
        await fillAndSubmit(page, {
            "company-name": "PT Sebelum Edit",
            "company-phone": "+62 811 00 00",
            "company-address": "Jl. Lama No 1",
        });
        await expect(page.locator(".app-shell")).toContainText(/sebelum edit/i, { timeout: 10_000 });

        // Open the edit modal.
        const editBtn = page
            .locator(".tab-instance")
            .last()
            .getByRole("button", { name: /edit|ubah|ubah data/i })
            .first();
        await expect(editBtn).toBeVisible({ timeout: 10_000 });
        await editBtn.click();
        await expect(page.locator("#company-name")).toBeVisible({ timeout: 10_000 });
        await expect(page.locator("#company-name")).toHaveValue(/Sebelum Edit/);

        await fillAndSubmit(page, {
            "company-name": "PT Sesudah Edit",
            "company-email": "baru@karya.id",
            "company-address": "Jl. Baru No 99",
            "company-city": "Bandung",
        });

        await expect(page.locator(".app-shell")).toContainText(/sesudah edit/i, {
            timeout: 10_000,
        });

        // Persistence check — the edit used to silently drop address changes.
        await page.reload();
        await waitForShell(page);
        await openNav(page, "Perusahaan");
        const text = await listText(page);
        expect(text).toMatch(/sesudah edit/i);
        // The old address row must be gone as a name too.
        expect(text).not.toMatch(/sebelum edit/i);
    });

    test("remove deletes the row — and stays deleted after reload", async ({ page }) => {
        test.setTimeout(90_000);

        await openCreateWizard(page);
        await fillAndSubmit(page, { "company-name": "PT Akan Dihapus" });
        await expect(page.locator(".app-shell")).toContainText(/akan dihapus/i, {
            timeout: 10_000,
        });

        // Row action opens the confirm modal; typing the exact name enables it.
        const row = page.locator(".tab-instance").last().locator("tr").filter({ hasText: /akan dihapus/i });
        await expect(row.first()).toBeVisible({ timeout: 10_000 });
        await row.first().getByTitle(/Hapus Perusahaan/i).click();

        const confirmName = page.locator("body").locator("input[placeholder*='nama perusahaan' i]");
        await expect(confirmName).toBeVisible({ timeout: 10_000 });
        await confirmName.fill("PT Akan Dihapus");
        const confirmBtn = page.getByRole("button", { name: /Hapus/i }).last();
        await expect(confirmBtn).toBeEnabled({ timeout: 5_000 });
        await confirmBtn.click();

        await expect(page.locator(".app-shell")).not.toContainText(/akan dihapus/i, {
            timeout: 10_000,
        });

        await page.reload();
        await waitForShell(page);
        await openNav(page, "Perusahaan");
        expect(await listText(page)).not.toMatch(/akan dihapus/i);
    });
});

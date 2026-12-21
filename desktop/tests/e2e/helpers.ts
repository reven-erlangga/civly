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
 * Install a localStorage-backed fake of the Tauri invoke bridge so browser
 * E2E can exercise the offline-first flows that need local persistence
 * (create → queue → reload). Commands the fake does not know are rejected,
 * exactly like the no-Tauri browser environment. SQLite itself is covered
 * by the Rust command tests.
 */
export async function installTauriStub(page: Page): Promise<void> {
    await page.addInitScript(() => {
        const read = (key: string, fallback: unknown) => {
            try {
                const raw = localStorage.getItem(key);
                return raw ? JSON.parse(raw) : fallback;
            } catch {
                return fallback;
            }
        };
        const write = (key: string, value: unknown) =>
            localStorage.setItem(key, JSON.stringify(value));

        (window as Record<string, any>).__TAURI_INTERNALS__ = {
            transformCallback: (cb: number) => {
                (window as Record<string, any>)[`_${cb}`] = () => {};
                return cb;
            },
            invoke: async (cmd: string, args: Record<string, any> = {}) => {
                switch (cmd) {
                    case "create_company": {
                        const p = args.payload ?? {};
                        const entry = {
                            company: {
                                id: crypto.randomUUID(),
                                name: p.name ?? "",
                                code: p.code ?? null,
                                status: p.status ?? "active",
                                ...p,
                            },
                            contacts: (p.contacts ?? []).map(
                                (c: Record<string, any>, i: number) => ({
                                    id: String(i + 1),
                                    contact_type: c.type,
                                    value: c.value,
                                }),
                            ),
                            locations: (p.locations ?? []).map(
                                (l: Record<string, any>, i: number) => ({
                                    id: String(i + 1),
                                    address_line1: l.addressLine1 ?? l.address_line1 ?? null,
                                }),
                            ),
                        };
                        const db = read("e2e_companies", [] as unknown[]);
                        (db as unknown[]).push(entry);
                        write("e2e_companies", db);
                        return entry;
                    }
                    case "list_companies":
                        return read("e2e_companies", []);
                    case "get_preferences_by_prefix": {
                        const prefix = String(args.prefix ?? "");
                        const result: Record<string, string> = {};
                        for (let i = 0; i < localStorage.length; i++) {
                            const key = localStorage.key(i);
                            if (!key || !key.startsWith(prefix)) continue;
                            const value = localStorage.getItem(key);
                            if (value !== null) result[key] = value;
                        }
                        return result;
                    }
                    case "list_companies_page": {
                        const all = read("e2e_companies", []) as any[];
                        const search = String(args.search ?? "").trim().toLowerCase();
                        const filtered = search
                            ? all.filter((e) => String(e?.company?.name ?? "").toLowerCase().includes(search))
                            : all;
                        const offset = Number(args.offset ?? 0);
                        const limit = Number(args.limit ?? 50);
                        return { items: filtered.slice(offset, offset + limit), total: filtered.length };
                    }
                    case "create_procurement": {
                        const p = args.payload ?? {};
                        const entry = {
                            id: crypto.randomUUID(),
                            name: p.name ?? "",
                            status: "Draft",
                            ...p,
                        };
                        const db = read("e2e_procurements", [] as unknown[]);
                        (db as unknown[]).push(entry);
                        write("e2e_procurements", db);
                        return entry;
                    }
                    case "list_procurements":
                        return read("e2e_procurements", []);
                    case "list_procurements_page": {
                        const all = read("e2e_procurements", []) as any[];
                        const search = String(args.search ?? "").trim().toLowerCase();
                        const status = String(args.status ?? "").trim();
                        const filtered = all.filter((p) => {
                            const matchesSearch =
                                !search ||
                                String(p?.name ?? "").toLowerCase().includes(search) ||
                                String(p?.description ?? "").toLowerCase().includes(search);
                            const matchesStatus = !status || p?.status === status;
                            return matchesSearch && matchesStatus;
                        });
                        const offset = Number(args.offset ?? 0);
                        const limit = Number(args.limit ?? 50);
                        return {
                            items: filtered.slice(offset, offset + limit),
                            total: filtered.length,
                            activeCount: all.filter((p) => p?.status === "Active").length,
                            completedCount: all.filter((p) => p?.status === "Completed").length,
                        };
                    }
                    case "queue_offline_data": {
                        const q = read("e2e_queue", []) as Record<string, unknown>[];
                        q.push({
                            id: q.length + 1,
                            entity_type: args.entityType,
                            action: args.action,
                            payload: args.payload,
                            idempotency_key: args.idempotencyKey,
                            status: "pending",
                            retry_count: 0,
                        });
                        write("e2e_queue", q);
                        return q.length;
                    }
                    case "add_sync_history": {
                        const h = read("e2e_history", []) as Record<string, unknown>[];
                        h.push({
                            id: h.length + 1,
                            entity_type: args.entityType,
                            action: args.action,
                            payload: args.payload,
                            status: args.status,
                        });
                        write("e2e_history", h);
                        return h.length;
                    }
                    case "pop_sync_queue": {
                        const q = read("e2e_queue", []) as Record<string, any>[];
                        const next = q.find((it) => it.status === "pending");
                        if (next) next.status = "processing";
                        write("e2e_queue", q);
                        return next ?? null;
                    }
                    case "mark_sync_synced":
                    case "mark_sync_failed": {
                        const q = read("e2e_queue", []) as Record<string, any>[];
                        const item = q.find((it) => it.id === args.id);
                        if (item) item.status = cmd === "mark_sync_synced" ? "synced" : "failed";
                        write("e2e_queue", q);
                        return null;
                    }
                    case "save_attachment_local":
                        return `/attachments/${args.fileName ?? "file"}`;
                    default:
                        throw new Error(`e2e stub: unhandled command ${cmd}`);
                }
            },
        };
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

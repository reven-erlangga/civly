import type { BrowserContext } from "@e2e-dev/web";

/**
 * Configure standard browser initialization for agentic e2e tests.
 * Stubs Tauri IPC calls in localStorage so creation & listing survive in web mode.
 */
export async function setupAgentTest(browser: { addInitScript: (fn: any, arg?: any) => Promise<void> }, opts?: { serverUrl?: string; backendUp?: boolean }) {
    await browser.addInitScript((options) => {
        localStorage.setItem("pref_wizard_done", "1");
        localStorage.setItem("pref_permission_notifications_decision", "false");
        localStorage.setItem("pref_permission_microphone_decision", "false");
        localStorage.setItem("pref_language", "id");
        if (options?.serverUrl) {
            localStorage.setItem("pref_server_url", options.serverUrl);
        }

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
                            contacts: p.contacts ?? [],
                            locations: p.locations ?? [],
                        };
                        const db = read("e2e_companies", [] as unknown[]);
                        (db as unknown[]).push(entry);
                        write("e2e_companies", db);
                        return entry;
                    }
                    case "list_companies":
                        return read("e2e_companies", []);
                    case "create_procurement": {
                        const p = args.payload ?? {};
                        const companyId = p.companyId || p.clientId || null;
                        const companies = read("e2e_companies", [] as any[]);
                        const matchingCompany = companies.find((c: any) => (c.company?.id === companyId || c.id === companyId));
                        const compObj = matchingCompany ? (matchingCompany.company || matchingCompany) : null;
                        const entry = {
                            id: crypto.randomUUID(),
                            name: p.name ?? "",
                            status: p.status ?? "Draft",
                            budget: p.budget ?? 0,
                            ...p,
                            companyId: companyId,
                            clientId: companyId,
                            company: compObj ? { id: compObj.id, name: compObj.name } : null,
                            client: compObj ? { id: compObj.id, name: compObj.name } : null,
                        };
                        const db = read("e2e_procurements", [] as unknown[]);
                        (db as unknown[]).push(entry);
                        write("e2e_procurements", db);
                        return entry;
                    }
                    case "list_procurements":
                        return read("e2e_procurements", []);
                    case "get_procurement": {
                        const db = read("e2e_procurements", [] as any[]);
                        return db.find((item: any) => item.id === args.id) ?? null;
                    }
                    case "save_procurement_sync": {
                        const proc = args.procurement;
                        if (proc?.id) {
                            const db = read("e2e_procurements", [] as any[]);
                            const idx = db.findIndex((item: any) => item.id === proc.id);
                            if (idx !== -1) db[idx] = proc;
                            else db.push(proc);
                            write("e2e_procurements", db);
                        }
                        return null;
                    }
                    case "set_preference": {
                        localStorage.setItem(`pref_${args.key}`, String(args.value));
                        return null;
                    }
                    case "get_preference": {
                        return localStorage.getItem(`pref_${args.key}`);
                    }
                    case "get_device_fingerprint":
                    case "get_machine_id": {
                        return "mock-e2e-fingerprint";
                    }
                    case "list_sticky_notes": {
                        return read("e2e_sticky_notes", []);
                    }
                    case "create_sticky_note": {
                        const p = args.payload ?? {};
                        const note = {
                            id: p.id || crypto.randomUUID(),
                            pc_fingerprint: args.fingerprint || "mock-e2e-fingerprint",
                            title: p.title || "Catatan Baru",
                            content: p.content || "",
                            color: p.color || "#fff475",
                            created_at: new Date().toISOString(),
                            updated_at: new Date().toISOString(),
                            is_store: 0,
                        };
                        const notes = read("e2e_sticky_notes", [] as any[]);
                        notes.push(note);
                        write("e2e_sticky_notes", notes);
                        return note;
                    }
                    case "update_sticky_note": {
                        const notes = read("e2e_sticky_notes", [] as any[]);
                        const idx = notes.findIndex((n: any) => n.id === args.id);
                        if (idx !== -1) {
                            notes[idx] = { ...notes[idx], ...args.payload, updated_at: new Date().toISOString() };
                            write("e2e_sticky_notes", notes);
                        }
                        return null;
                    }
                    case "delete_sticky_note": {
                        const notes = read("e2e_sticky_notes", [] as any[]).filter((n: any) => n.id !== args.id);
                        write("e2e_sticky_notes", notes);
                        return null;
                    }
                    case "delete_all_sticky_notes": {
                        write("e2e_sticky_notes", []);
                        return null;
                    }
                    case "list_events": {
                        return read("e2e_events", []);
                    }
                    case "save_event": {
                        const p = args.payload ?? {};
                        const ev = {
                            id: p.id || crypto.randomUUID(),
                            title: p.title || "",
                            description: p.description || "",
                            event_date: p.eventDate || p.event_date || new Date().toISOString(),
                            project_id: p.projectId || p.project_id || null,
                            created_at: new Date().toISOString(),
                            is_store: 0,
                        };
                        const list = read("e2e_events", [] as any[]);
                        const idx = list.findIndex((item: any) => item.id === ev.id);
                        if (idx !== -1) list[idx] = ev;
                        else list.push(ev);
                        write("e2e_events", list);
                        return ev;
                    }
                    case "save_event_sync": {
                        const ev = args.event;
                        if (ev?.id) {
                            const list = read("e2e_events", [] as any[]);
                            const idx = list.findIndex((item: any) => item.id === ev.id);
                            if (idx !== -1) list[idx] = ev;
                            else list.push(ev);
                            write("e2e_events", list);
                        }
                        return null;
                    }
                    case "delete_event": {
                        const list = read("e2e_events", [] as any[]).filter((item: any) => item.id !== args.id);
                        write("e2e_events", list);
                        return null;
                    }
                    default:
                        return null;
                }
            },
        };
    }, opts);
}

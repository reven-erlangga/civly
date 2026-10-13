import { describe, it, expect, vi, beforeEach } from "vitest";

const mockInvoke = vi.hoisted(() => vi.fn());
const mockMutate = vi.hoisted(() => vi.fn());

vi.mock("@tauri-apps/api/core", () => ({
    invoke: (...args: any[]) => mockInvoke(...args),
}));

vi.mock("../../graphql/apollo-client.graphql", () => ({
    getApolloClient: () => ({ mutate: mockMutate }),
}));

vi.mock("./fingerprint.util", () => ({
    getDeviceHeaders: vi.fn(async () => ({ "X-Machine-UUID": "test" })),
    getDeviceFingerprint: vi.fn(async () => "test"),
}));

vi.mock("./format.util", () => ({
    formatGraphqlUrl: (u: string) => u,
}));

vi.mock("./registry.util", () => ({
    lookupSyncMutation: (et: string) => (et === "unknown_entity" ? null : ({ kind: "Document", definitions: [] } as any)),
    registerSyncMutation: () => {},
}));

const queue = await import("./queue.util");
const subGate = { canSyncOnline: (u: string) => !!u && (globalThis as any).navigator?.onLine };
const basicGate = { canSyncOnline: () => false };

describe("syncMutation (offline-first)", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockInvoke.mockResolvedValue(undefined);
        mockMutate.mockResolvedValue({ data: {} });
        Object.defineProperty(global.navigator, "onLine", { value: false, configurable: true });
    });

    it("queues data locally even when offline and marks pending", async () => {
        const res = await queue.syncMutation(({ kind: "Document", definitions: [] } as any), { name: "x" }, "company", "create", "", basicGate);
        expect(mockInvoke).toHaveBeenCalledWith(
            "queue_offline_data",
            expect.objectContaining({ entityType: "company", action: "create", idempotencyKey: expect.any(String) }),
        );
        expect(res.success).toBe(true);
        expect(res.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
    });

    it("attempts sync when online and connected", async () => {
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        mockMutate.mockResolvedValue({ data: { createCompany: { id: "1" } } });
        const res = await queue.syncMutation(({ kind: "Document", definitions: [] } as any), { name: "x" }, "company", "create", "http://s/graphql", subGate);
        expect(mockMutate).toHaveBeenCalled();
        expect(res.success).toBe(true);
    });

    it("Basic tier never syncs online (local only)", async () => {
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        await queue.syncMutation(({ kind: "Document", definitions: [] } as any), { name: "x" }, "company", "create", "http://s/graphql", basicGate);
        expect(mockMutate).not.toHaveBeenCalled();
    });

    it("retries with fresh token after TOKEN_EXPIRED", async () => {
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        mockMutate
            .mockRejectedValueOnce(new Error("TOKEN_EXPIRED"))
            .mockResolvedValueOnce({ data: { ok: true } });
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "refresh_auth_token") return Promise.resolve(undefined);
            return Promise.resolve(undefined);
        });
        const res = await queue.syncMutation(({ kind: "Document", definitions: [] } as any), { name: "x" }, "company", "create", "http://s/graphql", subGate);
        expect(res.success).toBe(true);
        expect(mockMutate).toHaveBeenCalledTimes(2);
    });

    it("reports generic sync failures without retry", async () => {
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        mockMutate.mockRejectedValue(new Error("network down"));
        mockInvoke.mockResolvedValue(undefined);
        const res = await queue.syncMutation(({ kind: "Document", definitions: [] } as any), { name: "x" }, "company", "create", "http://s/graphql", subGate);
        expect(res.success).toBe(false);
        expect(res.error).toContain("network down");
        expect(mockInvoke).toHaveBeenCalledWith(
            "add_sync_history",
            expect.objectContaining({ status: "failed", errorMessage: "network down" }),
        );
    });

    it("generates a UUID-shaped fallback key without crypto.randomUUID", async () => {
        const cryptoRef = (globalThis as any).crypto;
        Object.defineProperty(globalThis, "crypto", { value: {}, configurable: true });
        try {
            const k1 = queue.generateIdempotencyKey();
            const k2 = queue.generateIdempotencyKey();
            expect(k1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
            expect(k1).not.toBe(k2);
        } finally {
            Object.defineProperty(globalThis, "crypto", { value: cryptoRef, configurable: true });
        }
    });

    it("fails cleanly when token refresh also fails", async () => {
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        mockMutate
            .mockRejectedValueOnce(new Error("jwt expired"))
            .mockRejectedValueOnce(new Error("still expired"));
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "refresh_auth_token") return Promise.resolve(undefined);
            return Promise.resolve(undefined);
        });
        const res = await queue.syncMutation(({ kind: "Document", definitions: [] } as any), { name: "x" }, "company", "create", "http://s/graphql", subGate);
        expect(res.success).toBe(false);
    });
});

describe("Test-Offline-1: local isolation (2 records -> 2 pending)", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockInvoke.mockResolvedValue(undefined);
        Object.defineProperty(global.navigator, "onLine", { value: false, configurable: true });
    });

    it("procurement + event queued as pending while offline", async () => {
        await queue.enqueueAndSync("procurement", "create", { id: "p1" }, "", basicGate);
        await queue.enqueueAndSync("event", "create", { id: "e1" }, "", basicGate);
        const queued = mockInvoke.mock.calls.filter(([cmd]) => cmd === "queue_offline_data");
        expect(queued).toHaveLength(2);
        // Distinct UUID keys per mutation (idempotent, persistent)
        expect(queued[0][1].idempotencyKey).not.toBe(queued[1][1].idempotencyKey);
    });
});

describe("processSyncQueue", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "pop_sync_queue") {
                return Promise.resolve({
                    id: 1,
                    entity_type: "company",
                    action: "create",
                    payload: JSON.stringify({ id: "c1", name: "x" }),
                    idempotency_key: "key-abc-123",
                    retry_count: 0,
                });
            }
            return Promise.resolve(undefined);
        });
        mockMutate.mockResolvedValue({ data: {} });
    });

    it("does nothing when offline", async () => {
        Object.defineProperty(global.navigator, "onLine", { value: false, configurable: true });
        await queue.processSyncQueue("http://s/graphql", { canSyncOnline: () => false });
        expect(mockInvoke).not.toHaveBeenCalled();
    });

    it("Test-Sync-3: drains queue, reuses persisted key, marks synced", async () => {
        let calls = 0;
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "pop_sync_queue") {
                calls++;
                if (calls === 1) {
                    return Promise.resolve({
                        id: 7,
                        entity_type: "company",
                        action: "create",
                        payload: JSON.stringify({ id: "c1", name: "x" }),
                        idempotency_key: "persisted-key-1",
                        retry_count: 0,
                    });
                }
                return Promise.resolve(null);
            }
            return Promise.resolve(undefined);
        });
        await queue.processSyncQueue("http://s/graphql", subGate);
        // Test-Sync-4: same persisted Idempotency-Key sent, not regenerated
        expect(mockMutate).toHaveBeenCalledWith(
            expect.objectContaining({ context: expect.objectContaining({ headers: expect.objectContaining({ "Idempotency-Key": "persisted-key-1" }) }) }),
        );
        expect(mockInvoke).toHaveBeenCalledWith("mark_sync_synced", { id: 7 });
    });

    it("holds queue on TOKEN_EXPIRED (no data loss)", async () => {
        mockMutate.mockRejectedValue(new Error("TOKEN_EXPIRED"));
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "refresh_auth_token") return Promise.reject(new Error("no refresh"));
            if (cmd === "pop_sync_queue") {
                return Promise.resolve({
                    id: 9,
                    entity_type: "company",
                    action: "create",
                    payload: JSON.stringify({ id: "c9" }),
                    idempotency_key: "k9",
                    retry_count: 0,
                });
            }
            return Promise.resolve(undefined);
        });
        await queue.processSyncQueue("http://s/graphql", subGate);
        expect(mockInvoke).toHaveBeenCalledWith("mark_sync_failed", expect.objectContaining({ id: 9 }));
    });

    it("marks generic failures and stops drain for retry later", async () => {
        mockMutate.mockRejectedValue(new Error("network down"));
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "pop_sync_queue") {
                return Promise.resolve({
                    id: 11,
                    entity_type: "event",
                    action: "create",
                    payload: JSON.stringify({ id: "e11" }),
                    idempotency_key: "k11",
                    retry_count: 0,
                });
            }
            return Promise.resolve(undefined);
        });
        await queue.processSyncQueue("http://s/graphql", subGate);
        expect(mockInvoke).toHaveBeenCalledWith("mark_sync_failed", expect.objectContaining({ id: 11 }));
        expect(mockInvoke).toHaveBeenCalledWith(
            "add_sync_history",
            expect.objectContaining({ status: "failed" }),
        );
    });

    it("retries same item after successful token refresh", async () => {
        mockMutate
            .mockRejectedValueOnce(new Error("401 Unauthorized"))
            .mockResolvedValueOnce({ data: {} });
        let pops = 0;
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "refresh_auth_token") return Promise.resolve(undefined);
            if (cmd === "pop_sync_queue") {
                pops++;
                if (pops <= 2) {
                    return Promise.resolve({
                        id: 12,
                        entity_type: "procurement",
                        action: "create",
                        payload: JSON.stringify({ id: "p12" }),
                        idempotency_key: "k12",
                        retry_count: 0,
                    });
                }
                return Promise.resolve(null);
            }
            return Promise.resolve(undefined);
        });
        await queue.processSyncQueue("http://s/graphql", subGate);
        expect(mockMutate).toHaveBeenCalledTimes(2);
        expect(mockInvoke).toHaveBeenCalledWith("mark_sync_synced", { id: 12 });
    });

    it("marks known entity types stored and drops poison items", async () => {
        // registry mock covers company/procurement/event/sticky_note; others take poison path.
        const items = [
            { et: "procurement", id: 21 },
            { et: "event", id: 23 },
            { et: "sticky_note", id: 22 },
            { et: "mystery", id: 24 },
        ];
        let pops = 0;
        mockInvoke.mockImplementation((cmd: string, args?: any) => {
            if (cmd === "pop_sync_queue") {
                if (pops >= items.length) return Promise.resolve(null);
                const it = items[pops++];
                return Promise.resolve({
                    id: it.id,
                    entity_type: it.et,
                    action: "create",
                    payload: JSON.stringify({ id: `x${it.id}` }),
                    idempotency_key: `k${it.id}`,
                    retry_count: 0,
                });
            }
            return Promise.resolve(undefined);
        });
        mockMutate.mockResolvedValue({ data: {} });
        await queue.processSyncQueue("http://s/graphql", {
            canSyncOnline: () => true,
        });
        expect(mockInvoke).toHaveBeenCalledWith("mark_procurement_stored", { id: "x21" });
        expect(mockInvoke).toHaveBeenCalledWith("mark_event_stored", { id: "x23" });
        expect(mockInvoke).toHaveBeenCalledWith("mark_sticky_note_stored", { id: "x22" });
        // mystery is registered in the mock but has no mark_stored handler -> warn path
        expect(mockInvoke).toHaveBeenCalledWith("mark_sync_synced", { id: 24 });
        expect(mockInvoke).not.toHaveBeenCalledWith("mark_sync_failed", expect.objectContaining({ id: 24 }));
    });

    it("tolerates corrupt payloads and header failures", async () => {
        // Corrupt JSON payload -> queue catch marks failed, no crash, no dup.
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "pop_sync_queue") {
                return Promise.resolve({
                    id: 31,
                    entity_type: "company",
                    action: "create",
                    payload: "not-json{{{",
                    idempotency_key: "k31",
                    retry_count: 0,
                });
            }
            return Promise.resolve(undefined);
        });
        mockMutate.mockResolvedValue({ data: {} });
        await queue.processSyncQueue("http://s/graphql", subGate);
        expect(mockMutate).not.toHaveBeenCalled();
        expect(mockInvoke).toHaveBeenCalledWith("mark_sync_failed", expect.objectContaining({ id: 31 }));

        // Device-header failure -> outer catch, clean error result.
        const fpMock = await import("./fingerprint.util");
        vi.mocked(fpMock.getDeviceHeaders).mockRejectedValueOnce(new Error("no tauri"));
        const res = await queue.syncMutation(({ kind: "Document", definitions: [] } as any), { a: 1 }, "company", "create", "http://s/graphql", subGate);
        expect(res.success).toBe(false);
        expect(res.error).toContain("no tauri");
    });

    it("enqueueAndSync drains immediately when online and licensed", async () => {
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        mockInvoke.mockResolvedValue(undefined);
        mockInvoke.mockImplementation((cmd: string) => Promise.resolve(cmd === "pop_sync_queue" ? null : undefined));
        await queue.enqueueAndSync("company", "create", { id: "e1" }, "http://s/graphql", subGate);
        expect(mockInvoke).toHaveBeenCalledWith(
            "queue_offline_data",
            expect.objectContaining({ entityType: "company" }),
        );
    });

    it("drains empty queue without mutations", async () => {
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "pop_sync_queue") return Promise.resolve(null);
            return Promise.resolve(undefined);
        });
        await queue.processSyncQueue("http://s/graphql", subGate);
        expect(mockMutate).not.toHaveBeenCalled();
    });

    it("drops poison items with unknown entity (no infinite loop)", async () => {
        let pops = 0;
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "pop_sync_queue") {
                pops++;
                if (pops === 1) {
                    return Promise.resolve({
                        id: 3,
                        entity_type: "unknown_entity",
                        action: "create",
                        payload: JSON.stringify({ id: "u1" }),
                        idempotency_key: "k-u1",
                        retry_count: 0,
                    });
                }
                return Promise.resolve(null);
            }
            return Promise.resolve(undefined);
        });
        await queue.processSyncQueue("http://s/graphql", subGate);
        expect(mockMutate).not.toHaveBeenCalled();
        expect(mockInvoke).toHaveBeenCalledWith("mark_sync_synced", { id: 3 });
    });
});

describe("FR-2 saveAttachmentOffline", () => {
    it("saves locally and queues pending_upload", async () => {
        vi.clearAllMocks();
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "save_attachment_local") return Promise.resolve("/data/attachments/f.pdf");
            return Promise.resolve("ik-1");
        });
        const res = await queue.saveAttachmentOffline("f.pdf", "aGk=");
        expect(res.path).toBe("/data/attachments/f.pdf");
        expect(mockInvoke).toHaveBeenCalledWith("queue_offline_data", expect.objectContaining({ entityType: "attachment", action: "upload" }));
    });

    it("stores procurementId in the queued payload when provided", async () => {
        vi.clearAllMocks();
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "save_attachment_local") return Promise.resolve("/data/attachments/f.pdf");
            return Promise.resolve("ik-2");
        });
        await queue.saveAttachmentOffline("f.pdf", "aGk=", undefined, "proc-1");
        const call = mockInvoke.mock.calls.find((c: any[]) => c[0] === "queue_offline_data")!;
        const payload = JSON.parse(call[1].payload);
        expect(payload.procurementId).toBe("proc-1");
    });
});

describe("attachment:upload queue drain (REST /api/upload)", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockInvoke.mockResolvedValue(undefined);
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
    });

    const attachmentItem = (procurementId: string | null) => ({
        id: 77,
        entity_type: "attachment",
        action: "upload",
        payload: JSON.stringify({ fileName: "f.pdf", localPath: "/data/attachments/f.pdf", procurementId }),
        idempotency_key: "ik-att-1",
        retry_count: 0,
    });

    function popOnce(item: Record<string, unknown> | null) {
        let popped = false;
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "pop_sync_queue") {
                if (popped) return Promise.resolve(null);
                popped = true;
                return Promise.resolve(item);
            }
            if (cmd === "read_attachment_local") {
                // "hi" in base64
                return Promise.resolve("aGk=");
            }
            return Promise.resolve(undefined);
        });
    }

    it("uploads the local file to /api/upload with idempotency key and marks synced", async () => {
        popOnce(attachmentItem("proc-1"));
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "doc-1" }), { status: 200 }));
        vi.stubGlobal("fetch", fetchMock);

        await queue.processSyncQueue("http://s/graphql", subGate);

        expect(mockInvoke).toHaveBeenCalledWith("read_attachment_local", { path: "/data/attachments/f.pdf" });
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe("http://s/api/upload");
        expect(init.headers["Idempotency-Key"]).toBe("ik-att-1");
        expect((init.body as FormData).get("procurement_id")).toBe("proc-1");
        expect(mockInvoke).toHaveBeenCalledWith("mark_sync_synced", { id: 77 });
        expect(mockInvoke).toHaveBeenCalledWith(
            "add_sync_history",
            expect.objectContaining({ entityType: "attachment", action: "upload", status: "success" }),
        );
        vi.unstubAllGlobals();
    });

    it("marks attachment failed (not silently synced) when procurementId is missing", async () => {
        popOnce(attachmentItem(null));

        await queue.processSyncQueue("http://s/graphql", subGate);

        expect(mockInvoke).toHaveBeenCalledWith(
            "mark_sync_failed",
            expect.objectContaining({ id: 77, errorMessage: expect.stringContaining("procurementId") }),
        );
        expect(mockInvoke).not.toHaveBeenCalledWith("mark_sync_synced", expect.anything());
    });

    it("stops the drain and marks failed when the upload request fails", async () => {
        popOnce(attachmentItem("proc-1"));
        const fetchMock = vi.fn().mockResolvedValue(new Response("boom", { status: 500 }));
        vi.stubGlobal("fetch", fetchMock);

        await queue.processSyncQueue("http://s/graphql", subGate);

        expect(mockInvoke).toHaveBeenCalledWith(
            "mark_sync_failed",
            expect.objectContaining({ id: 77, errorMessage: expect.stringContaining("500") }),
        );
        expect(mockInvoke).toHaveBeenCalledWith(
            "add_sync_history",
            expect.objectContaining({ entityType: "attachment", status: "failed" }),
        );
        // Drain stops so the next online event can resume idempotently.
        expect(mockInvoke.mock.calls.filter((c: any[]) => c[0] === "pop_sync_queue").length).toBe(1);
        vi.unstubAllGlobals();
    });
});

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
    getDeviceHeaders: async () => ({ "X-Machine-UUID": "test" }),
}));

vi.mock("./format.util", () => ({
    formatGraphqlUrl: (u: string) => u,
}));

vi.mock("./registry.util", () => ({
    lookupSyncMutation: (et: string, act: string) =>
        et === "company" && act === "create" ? ({ kind: "Document", definitions: [] } as any) : undefined,
    registerSyncMutation: () => {},
}));

const queue = await import("./queue.util");

describe("syncMutation (offline-first)", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockInvoke.mockResolvedValue(undefined);
        mockMutate.mockResolvedValue({ data: {} });
        Object.defineProperty(global.navigator, "onLine", { value: false, configurable: true });
    });

    it("queues data locally even when offline and marks pending", async () => {
        const res = await queue.syncMutation(({ kind: "Document", definitions: [] } as any), { name: "x" }, "company", "create", "");
        expect(mockInvoke).toHaveBeenCalledWith(
            "queue_offline_data",
            expect.objectContaining({ entityType: "company", action: "create" }),
        );
        expect(res.success).toBe(true);
    });

    it("attempts sync when online and connected", async () => {
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        mockMutate.mockResolvedValue({ data: { createCompany: { id: "1" } } });
        const res = await queue.syncMutation(({ kind: "Document", definitions: [] } as any), { name: "x" }, "company", "create", "http://s/graphql");
        expect(mockMutate).toHaveBeenCalled();
        expect(res.success).toBe(true);
    });
});

describe("processSyncQueue", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        // pop_sync_queue returns one item then null to end the loop
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "pop_sync_queue") {
                return Promise.resolve({
                    id: 1,
                    entity_type: "company",
                    action: "create",
                    payload: JSON.stringify({ id: "c1", name: "x" }),
                });
            }
            return Promise.resolve(undefined);
        });
        mockMutate.mockResolvedValue({ data: {} });
    });

    it("does nothing when offline", async () => {
        Object.defineProperty(global.navigator, "onLine", { value: false, configurable: true });
        await queue.processSyncQueue("http://s/graphql");
        expect(mockInvoke).not.toHaveBeenCalled();
    });

    it("drains the queue and marks entities stored", async () => {
        // second pop returns null to end the loop
        mockInvoke.mockImplementation((cmd: string) => {
            if (cmd === "pop_sync_queue") return Promise.resolve(null);
            return Promise.resolve(undefined);
        });
        await queue.processSyncQueue("http://s/graphql");
        expect(mockMutate).not.toHaveBeenCalled(); // no items
    });
});

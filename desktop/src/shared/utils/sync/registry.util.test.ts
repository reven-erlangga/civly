import { describe, it, expect } from "vitest";
import { registerSyncMutation, lookupSyncMutation } from "./registry.util";

const docA = { kind: "Document", definitions: [] } as any;
const docB = { kind: "Document", definitions: [{ name: "x" }] } as any;

describe("sync mutation registry", () => {
    it("returns null for unregistered entity:action", () => {
        expect(lookupSyncMutation("nope", "create")).toBeNull();
    });

    it("round-trips a registered mutation", () => {
        registerSyncMutation("reg-test", "create", docA);
        expect(lookupSyncMutation("reg-test", "create")).toBe(docA);
    });

    it("scopes by action and overwrites on re-register", () => {
        registerSyncMutation("reg-test", "update", docB);
        expect(lookupSyncMutation("reg-test", "update")).toBe(docB);
        expect(lookupSyncMutation("reg-test", "create")).toBe(docA);
        registerSyncMutation("reg-test", "create", docB);
        expect(lookupSyncMutation("reg-test", "create")).toBe(docB);
    });
});

import { describe, it, expect, beforeEach } from "vitest";
import {
    createModalId,
    pushModal,
    removeModal,
    subscribeModalStack,
    isTopModal,
    stackLayer,
} from "./modal.store";

describe("modal.store", () => {
    let stack: string[];
    let unsub: () => void;

    beforeEach(() => {
        if (unsub) unsub();
        unsub = subscribeModalStack((value) => (stack = value));
    });

    it("createModalId returns increasing unique ids", () => {
        const a = createModalId();
        const b = createModalId();
        expect(a).not.toBe(b);
        expect(a).toMatch(/^modal-\d+$/);
    });

    it("pushModal appends and re-push moves to top without duplicates", () => {
        pushModal("a");
        pushModal("b");
        expect(stack).toEqual(["a", "b"]);

        pushModal("a");
        expect(stack).toEqual(["b", "a"]);
    });

    it("removeModal drops only the given id", () => {
        pushModal("a");
        pushModal("b");
        removeModal("a");
        expect(stack).toEqual(["b"]);
    });

    it("isTopModal is true only for the last entry of a non-empty stack", () => {
        pushModal("a");
        pushModal("b");
        expect(isTopModal("b", ["a", "b"])).toBe(true);
        expect(isTopModal("a", ["a", "b"])).toBe(false);
        expect(isTopModal("b", [])).toBe(false);
    });

    it("stackLayer clamps unknown ids to 0", () => {
        expect(stackLayer("a", ["a", "b"])).toBe(0);
        expect(stackLayer("b", ["a", "b"])).toBe(1);
        expect(stackLayer("ghost", ["a", "b"])).toBe(0);
    });
});

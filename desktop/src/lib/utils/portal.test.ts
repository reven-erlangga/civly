import { describe, it, expect } from "vitest";
import { portal } from "./portal";

describe("portal action", () => {
    it("moves the node to document.body", () => {
        const host = document.createElement("div");
        const node = document.createElement("div");
        host.appendChild(node);

        portal(node);

        expect(node.parentNode).toBe(document.body);
    });

    it("destroy() removes the node from body", () => {
        const node = document.createElement("div");
        const action = portal(node);
        expect(node.parentNode).toBe(document.body);

        action.destroy?.();

        expect(node.parentNode).not.toBe(document.body);
    });
});

import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockUiState } = vi.hoisted(() => ({
    mockUiState: { layout: "full" as string },
}));

vi.mock("$lib/stores/ui/ui.svelte", () => ({ uiState: mockUiState }));

import { computeEffectiveLayout, computeMaxWidth, computeMargins } from "./layout.util";

describe("layout.util", () => {
    beforeEach(() => {
        mockUiState.layout = "full";
    });

    it("fullBleed and narrow viewports always use the full layout", () => {
        mockUiState.layout = "center";
        expect(computeEffectiveLayout(1200, true)).toBe("full");
        expect(computeEffectiveLayout(500)).toBe("full");
        expect(computeMaxWidth(500)).toBe("9999px");
        expect(computeMargins(500)).toEqual({ marginLeft: "0", marginRight: "0" });
    });

    it("tablet width downgrades a non-full layout to center", () => {
        mockUiState.layout = "right";
        expect(computeEffectiveLayout(900)).toBe("center");
        expect(computeMaxWidth(900)).toBe("700px");
        const m = computeMargins(900);
        expect(m.marginLeft).toContain("(100% - 700px)");
        expect(m.marginRight).toContain("(100% - 700px)");
    });

    it("keeps the user's layout on desktop widths", () => {
        mockUiState.layout = "left";
        expect(computeEffectiveLayout(1400)).toBe("left");
        const m = computeMargins(1400);
        expect(m.marginLeft).toBe("0");
        expect(m.marginRight).toContain("100% - 960px");
    });

    it("max-width steps down with viewport width", () => {
        mockUiState.layout = "center";
        expect(computeMaxWidth(1500)).toBe("960px");
        expect(computeMaxWidth(1300)).toBe("860px");
        expect(computeMaxWidth(1100)).toBe("780px");
        expect(computeMaxWidth(1024)).toBe("780px");
    });

    it("right layout pushes content away from the left edge", () => {
        mockUiState.layout = "right";
        const m = computeMargins(1200);
        expect(m.marginLeft).toContain("100% - 860px");
        expect(m.marginRight).toBe("0");
    });
});

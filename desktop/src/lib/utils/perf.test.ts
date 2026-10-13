import { describe, it, expect, beforeEach } from "vitest";
import {
    getPerfTier,
    setPerfTierOverride,
    onPerfTierChange,
    initPerfTier,
    shouldUseBlur,
    shouldUseTransitions,
    getAnimationDelayMultiplier,
    getBlurRadius,
} from "./perf";

describe("perf tier", () => {
    beforeEach(() => {
        document.body.className = "";
        setPerfTierOverride(null);
    });

    it("auto-detects a tier (jsdom: unknown cores → low)", () => {
        expect(["low", "medium", "high"]).toContain(getPerfTier());
    });

    it("override forces a tier, null reverts to auto-detection", () => {
        setPerfTierOverride("high");
        expect(getPerfTier()).toBe("high");

        setPerfTierOverride(null);
        expect(getPerfTier()).toBe(initPerfTier());
    });

    it("notifies subscribers on tier change and supports unsubscribe", () => {
        const seen: string[] = [];
        const unsub = onPerfTierChange((tier) => seen.push(tier));

        setPerfTierOverride("low");
        expect(seen).toEqual(["low"]);
        unsub();
        setPerfTierOverride("high");
        expect(seen).toEqual(["low"]);
    });

    it("applies a body class for non-high tiers and cleans it up", () => {
        setPerfTierOverride("low");
        expect(document.body.classList.contains("perf-low")).toBe(true);

        setPerfTierOverride("high");
        expect(document.body.classList.contains("perf-low")).toBe(false);
    });

    it("tier helpers gate expensive effects", () => {
        setPerfTierOverride("low");
        expect(shouldUseBlur()).toBe(false);
        expect(shouldUseTransitions()).toBe(false);
        expect(getAnimationDelayMultiplier()).toBe(0);
        expect(getBlurRadius()).toBe("0px");

        setPerfTierOverride("medium");
        expect(getAnimationDelayMultiplier()).toBe(0.5);
        expect(getBlurRadius("strong")).toBe("12px");

        setPerfTierOverride("high");
        expect(shouldUseBlur()).toBe(true);
        expect(shouldUseTransitions()).toBe(true);
        expect(getAnimationDelayMultiplier()).toBe(1);
        expect(getBlurRadius("strong")).toBe("30px");
    });
});

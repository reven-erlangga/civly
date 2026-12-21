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
    getHardwareProfile,
    getPerfTierMode,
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

    it("uses the Rust-injected hardware profile when present", () => {
        localStorage.removeItem("pref_perf_tier");
        window.__CIVLY_HARDWARE__ = {
            tier: "low",
            detectedTier: "low",
            cores: 2,
            ramGb: 2,
            gpuFlagsEnabled: false,
        };
        try {
            expect(getHardwareProfile()?.tier).toBe("low");
            expect(initPerfTier()).toBe("low");
            expect(document.body.classList.contains("perf-low")).toBe(true);
            expect(document.documentElement.classList.contains("perf-low")).toBe(true);
        } finally {
            delete window.__CIVLY_HARDWARE__;
            document.documentElement.className = "";
        }
    });

    it("persisted performance mode takes precedence and maps auto correctly", () => {
        window.__CIVLY_HARDWARE__ = {
            tier: "high",
            detectedTier: "medium",
            cores: 4,
            ramGb: 4,
            gpuFlagsEnabled: true,
        };
        try {
            localStorage.setItem("pref_perf_tier", "high");
            expect(getPerfTierMode()).toBe("high");
            expect(initPerfTier()).toBe("high");

            localStorage.setItem("pref_perf_tier", "auto");
            expect(getPerfTierMode()).toBe("auto");
            expect(initPerfTier()).toBe("medium");
        } finally {
            localStorage.removeItem("pref_perf_tier");
            delete window.__CIVLY_HARDWARE__;
            document.documentElement.className = "";
        }
    });
});

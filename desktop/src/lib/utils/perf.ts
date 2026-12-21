/**
 * Performance Tier Detection
 *
 * Classifies the current device into one of three tiers based on hardware
 * capabilities. In the Tauri desktop shell the effective tier is decided by
 * Rust (`HardwareProfile`) and injected as `window.__CIVLY_HARDWARE__` before
 * any page script runs. A persisted user preference (`pref_perf_tier`) or an
 * explicit override takes precedence. The browser fallback uses Navigator APIs
 * (Playwright/browser dev builds).
 *
 * Tier criteria:
 *   low    — < 4 CPU cores OR < 4 GB RAM
 *   medium — 4–7 CPU cores AND 4–7 GB RAM (or unknown RAM)
 *   high   — ≥ 8 CPU cores AND ≥ 8 GB RAM
 */

export type PerfTier = "low" | "medium" | "high";
export type PerfTierMode = PerfTier | "auto";

export interface HardwareProfile {
    tier: PerfTier;
    detectedTier?: PerfTier;
    cores?: number;
    ramGb?: number | null;
    gpuFlagsEnabled?: boolean;
}

declare global {
    interface Window {
        __CIVLY_HARDWARE__?: HardwareProfile;
    }
}

const VALID_TIERS: PerfTier[] = ["low", "medium", "high"];

export function isPerfTier(value: unknown): value is PerfTier {
    return typeof value === "string" && VALID_TIERS.includes(value as PerfTier);
}

function detectHardwareTier(): PerfTier {
    if (typeof navigator === "undefined") return "high"; // SSR default

    const cores = navigator.hardwareConcurrency || 0;
    const ram = (navigator as any).deviceMemory || 0; // GB, may be 0 if unknown

    // Unknown RAM -> fall back to cores only
    if (ram === 0) {
        if (cores >= 8) return "high";
        if (cores >= 4) return "medium";
        return "low";
    }

    if (cores >= 8 && ram >= 8) return "high";
    if (cores >= 4 && ram >= 4) return "medium";
    return "low";
}

/** Hardware profile injected by the Rust shell (null in browser builds). */
export function getHardwareProfile(): HardwareProfile | null {
    if (typeof window === "undefined") return null;
    const injected = window.__CIVLY_HARDWARE__;
    if (!injected || !isPerfTier(injected.tier)) return null;
    return injected;
}

function resolveTier(): PerfTier {
    if (typeof localStorage !== "undefined") {
        try {
            const raw = localStorage.getItem("pref_perf_tier");
            if (isPerfTier(raw)) return raw;
            if (raw === "auto") {
                const hw = getHardwareProfile();
                if (hw) return hw.detectedTier ?? hw.tier;
                return detectHardwareTier();
            }
        } catch {}
    }
    const hw = getHardwareProfile();
    if (hw) return hw.tier;
    return detectHardwareTier();
}

let currentTier: PerfTier = resolveTier();
const listeners = new Set<(tier: PerfTier) => void>();

/** Get the current performance tier (read-only). */
export function getPerfTier(): PerfTier {
    return currentTier;
}

/** Get the current persisted preference mode ("auto" when unset/invalid). */
export function getPerfTierMode(): PerfTierMode {
    if (typeof localStorage === "undefined") return "auto";
    try {
        const raw = localStorage.getItem("pref_perf_tier");
        if (isPerfTier(raw)) return raw;
        return "auto";
    } catch {
        return "auto";
    }
}

/**
 * Force a tier override (e.g. from user preference/tests).
 * Pass `null` to revert to the injected/stored/auto-detected tier.
 */
export function setPerfTierOverride(tier: PerfTier | null): void {
    currentTier = tier ?? resolveTier();
    applyTierClass(currentTier);
    listeners.forEach((fn) => fn(currentTier));
}

/** Subscribe to tier changes (returns unsubscribe fn). */
export function onPerfTierChange(fn: (tier: PerfTier) => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

const TIER_CLASSES: PerfTier[] = ["low", "medium", "high"];

function applyTierClass(tier: PerfTier): void {
    if (typeof document === "undefined") return;
    const targets: Element[] = [document.body, document.documentElement];
    for (const target of targets) {
        if (!target) continue;
        TIER_CLASSES.forEach((c) => target.classList.remove(`perf-${c}`));
        // Apply the current one (skip "high" — that's the default, no class needed)
        if (tier !== "high") {
            target.classList.add(`perf-${tier}`);
        }
    }
}

/** Call once on app startup to set the initial class. */
export function initPerfTier(): PerfTier {
    currentTier = resolveTier();
    applyTierClass(currentTier);
    return currentTier;
}

/** Should we use backdrop-filter blur? (expensive on low-end GPUs) */
export function shouldUseBlur(): boolean {
    return currentTier === "high";
}

/** Should we use reduced blur (smaller radius)? */
export function shouldUseReducedBlur(): boolean {
    return currentTier === "medium";
}

/** Should we use slide/fly/fade entrance transitions? */
export function shouldUseTransitions(): boolean {
    return currentTier !== "low";
}

/** Should we use the theme-reveal view transition animation? */
export function shouldUseViewTransition(): boolean {
    return currentTier === "high";
}

/** Get the animation delay multiplier (0 = instant, 1 = normal). */
export function getAnimationDelayMultiplier(): number {
    switch (currentTier) {
        case "low": return 0;
        case "medium": return 0.5;
        case "high": return 1;
    }
}

/** Get blur radius for the given tier. */
export function getBlurRadius(variant: "normal" | "strong" = "normal"): string {
    switch (currentTier) {
        case "low": return "0px";
        case "medium": return variant === "strong" ? "12px" : "8px";
        case "high": return variant === "strong" ? "30px" : "20px";
    }
}

/**
 * Performance Tier Detection
 *
 * Classifies the current device into one of three tiers based on hardware
 * capabilities. The tier controls which CSS classes are applied and which
 * animations/transitions are enabled.
 *
 * Tier criteria:
 *   low    — < 4 CPU cores  OR  < 4 GB RAM
 *   medium — 4–7 CPU cores  AND  4–7 GB RAM  (or unknown RAM)
 *   high   — ≥ 8 CPU cores AND ≥ 8 GB RAM
 *
 * The detection runs once at import time and is frozen for the session.
 * A user override can force a specific tier via the Preferences panel.
 */

export type PerfTier = "low" | "medium" | "high";

// ── Hardware detection ───────────────────────────────────────────────────

function detectHardwareTier(): PerfTier {
    if (typeof navigator === "undefined") return "high"; // SSR default

    const cores = navigator.hardwareConcurrency || 0;
    const ram = (navigator as any).deviceMemory || 0; // GB, may be 0 if unknown

    // Unknown RAM → fall back to cores only
    if (ram === 0) {
        if (cores >= 8) return "high";
        if (cores >= 4) return "medium";
        return "low";
    }

    if (cores >= 8 && ram >= 8) return "high";
    if (cores >= 4 && ram >= 4) return "medium";
    return "low";
}

// ── Singleton ────────────────────────────────────────────────────────────

let currentTier: PerfTier = detectHardwareTier();
const listeners = new Set<(tier: PerfTier) => void>();

/** Get the current performance tier (read-only). */
export function getPerfTier(): PerfTier {
    return currentTier;
}

/**
 * Force a tier override (e.g. from user preference).
 * Pass `null` to revert to auto-detection.
 */
export function setPerfTierOverride(tier: PerfTier | null): void {
    currentTier = tier ?? detectHardwareTier();
    applyTierClass(currentTier);
    listeners.forEach((fn) => fn(currentTier));
}

/** Subscribe to tier changes (returns unsubscribe fn). */
export function onPerfTierChange(fn: (tier: PerfTier) => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

// ── CSS class application ────────────────────────────────────────────────

const TIER_CLASSES: PerfTier[] = ["low", "medium", "high"];

function applyTierClass(tier: PerfTier): void {
    if (typeof document === "undefined") return;
    const body = document.body;
    // Remove all tier classes first
    TIER_CLASSES.forEach((c) => body.classList.remove(`perf-${c}`));
    // Apply the current one (skip "high" — that's the default, no class needed)
    if (tier !== "high") {
        body.classList.add(`perf-${tier}`);
    }
}

/** Call once on app startup to set the initial class. */
export function initPerfTier(): PerfTier {
    currentTier = detectHardwareTier();
    applyTierClass(currentTier);
    return currentTier;
}

// ── Tier-aware helpers ───────────────────────────────────────────────────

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

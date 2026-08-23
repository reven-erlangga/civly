import { getPerfTier } from "$lib/utils/perf";

/**
 * Reusable animation utility classes.
 *
 * On low-end devices, entrance animations are replaced with instant
 * appearance (no slide-up delay) and spinners use simpler CSS.
 *
 * Usage:
 *   import { animations } from "$lib/guidelines";
 *   <div class={animations.slideUp}>...</div>
 */
function slideUpClass(): string {
  return getPerfTier() === "low" ? "" : "animate-up";
}

export const animations = {
  /** Slide-up entrance animation (instant on low-end). */
  get slideUp(): string {
    return slideUpClass();
  },

  /** Large page-level spinner (accent bg circle with DynamicIcon). */
  pageSpinner:
    "w-8 h-8 rounded-xl bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center animate-spin",

  /** Small button-level spinner (white ring). */
  buttonSpinner:
    "w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin",

  /** Pulse glow animation class. */
  get pulseHighlight(): string {
    return getPerfTier() === "low" ? "" : "pulse-highlight";
  },
} as const;

import { colors } from "./colors.ts";

/**
 * CSS custom property tokens — the SINGLE SOURCE OF TRUTH for every
 * `var(--…)` used by the app's styles.
 *
 * `pnpm tokens:sync` reads this file and regenerates
 * `src/lib/styles/tokens.css` (imported by `src/lib/styles/app.css`).
 *
 * Rules:
 * - Colors are imported from `./colors.ts` (never duplicated here).
 * - Add/change a variable here, then run `pnpm tokens:sync`.
 * - The script runs automatically via `predev`/`prebuild`.
 */
const fontMain =
    `"SF Pro Text", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;

const transition =
    `opacity 0.15s cubic-bezier(0.2, 0.8, 0.2, 1), transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1), background-color 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)`;

export const tokens = {
    /** Dark theme (default) — emitted inside `:root`. */
    dark: {
        "font-main": fontMain,
        accent: colors.accent,
        "accent-bright": colors.accentBright,
        "accent-dim": colors.accentDim,
        "bg-app": colors.bgApp,
        "bg-window": colors.bgWindow,
        "bg-card": colors.bgCard,
        "text-main": colors.textMain,
        "text-muted": colors.textMuted,
        "text-dim": colors.textDim,
        "glass-border": colors.glassBorder,
        "glass-shadow": colors.glassShadow,
        /** Semantic status colors (iOS dark-mode variants). */
        "color-success": colors.success,
        "color-warning": colors.warning,
        "color-danger": colors.danger,
        "color-info": colors.info,
        "color-danger-hover": colors.dangerHover,
        /** Backdrop blur strength for `.floating-glass` surfaces. */
        "glass-blur": "20px",
        /** Stronger backdrop blur for context menus / popovers. */
        "glass-blur-lg": "30px",
        /** Accent glow shadows (primary CTAs, active tabs, focus rings). */
        "shadow-accent-xs": "0 2px 10px rgba(10, 132, 255, 0.35)",
        "shadow-accent-sm": "0 4px 12px rgba(10, 132, 255, 0.2)",
        "shadow-accent-md": "0 8px 20px rgba(10, 132, 255, 0.18)",
        "shadow-accent-lg": "0 8px 24px rgba(10, 132, 255, 0.3)",
        "shadow-accent-xl": "0 12px 32px rgba(10, 132, 255, 0.4)",
        /** Neutral elevation shadows.
         * Values are preserved verbatim from the legacy hardcodes (no visual
         * change). NOTE: the xs→xl scale is NOT strictly ordered by visual
         * weight (xs alpha 0.12 > sm 0.06) — pick a token by matching the
         * surface, not by name intuition. */
        "shadow-elevation-xs": "0 2px 8px rgba(0, 0, 0, 0.12)",
        "shadow-elevation-sm": "0 4px 12px rgba(0, 0, 0, 0.06)",
        "shadow-elevation-md": "0 10px 24px rgba(0, 0, 0, 0.08)",
        "shadow-elevation-lg": "0 10px 30px rgba(0, 0, 0, 0.12)",
        "shadow-elevation-xl": "0 15px 40px rgba(0, 0, 0, 0.08)",
        "shadow-elevation-card": "0 8px 30px rgba(0, 0, 0, 0.08)",
        "shadow-elevation-card-hover": "0 12px 40px rgba(0, 0, 0, 0.18)",
        "shadow-elevation-card-hover-soft": "0 14px 30px rgba(0, 0, 0, 0.06)",
        // Remaining one-off neutral shadows (exact legacy values preserved).
        "shadow-elevation-soft": "0 2px 8px rgba(0, 0, 0, 0.04)",
        "shadow-elevation-focus": "0 4px 16px rgba(0, 0, 0, 0.08)",
        "shadow-elevation-chip": "0 4px 12px rgba(0, 0, 0, 0.08)",
        "shadow-elevation-panel": "0 8px 24px rgba(0, 0, 0, 0.08)",
        "shadow-elevation-week": "0 6px 16px rgba(0, 0, 0, 0.06)",
        "shadow-elevation-card-soft": "0 8px 24px rgba(0, 0, 0, 0.06)",
        "shadow-elevation-overlay": "0 40px 80px rgba(0, 0, 0, 0.6)",
        "shadow-elevation-overlay-hover": "0 40px 80px rgba(0, 0, 0, 0.12)",
        "radius-floating": "20px",
        "radius-md": "14px",
        "radius-sm": "8px",
        "radius-pill": "9999px",
        transition,
    },

    /** Light theme — emitted inside `[data-theme="light"]` (overrides only). */
    light: {
        "bg-app": "#f2f2f7",
        "bg-window": "#ffffff",
        "bg-card": "rgba(0, 0, 0, 0.04)",
        "text-main": "#000000",
        "text-muted": "#1d1d1f",
        "text-dim": "#86868b",
        "glass-border": "rgba(0, 0, 0, 0.08)",
        // Minimalist light theme: no glass shadow.
        "glass-shadow": "none",
        // Minimalist light theme: softer card elevation.
        "shadow-elevation-card": "0 4px 20px rgba(0, 0, 0, 0.05)",
        // Minimalist light theme: softer overlay elevation.
        "shadow-elevation-overlay-hover": "0 40px 80px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.05)",
    },
} as const;

/**
 * Typography tokens for Civly.
 *
 * The app applies a global text-scale via `var(--text-scale)` on size classes
 * (e.g. `text-[calc(13px*var(--text-scale))]`). These constants document the
 * base font sizes used across atoms/features. Use them for consistency; keep
 * the `var(--text-scale)` wrapper for accessibility scaling.
 */
export const typography = {
  fontFamily: `"SF Pro Text", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`,

  /** Base sizes in px (before `--text-scale` is applied). */
  sizes: {
    xxs: 10,
    xs: 11,
    sm: 12,
    md: 13,
    lg: 14,
    xl: 16,
    "2xl": 18,
    "3xl": 22,
  },

  weights: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
} as const;

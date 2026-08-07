/**
 * Spacing scale for Civly.
 *
 * The app uses a 4px base grid. Prefer these tokens over arbitrary values so
 * spacing stays consistent. `px` values are the raw numeric grid steps.
 */
export const spacing = {
  /** Base grid unit in px. */
  base: 4,

  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
  "3xl": 48,
  "4xl": 64,
} as const;

/**
 * Shared gap/padding helpers derived from the base grid.
 * Values are raw px numbers (without unit) for use in templates like
 * `style="gap: {space.gap.md}px"` or CSS class utilities.
 */
export const gap = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

/**
 * Color palette for Civly.
 *
 * These tokens mirror the CSS custom properties defined in
 * `src/lib/styles/app.css`. Prefer referencing the CSS variables in markup
 * (`var(--accent)`) so theming stays reactive; these constants are provided for
 * TypeScript contexts (inline styles, charts, canvas) and as documentation.
 */
export const colors = {
  /** Primary brand accent (iOS blue). */
  accent: "#007aff",
  /** Subtle tinted background used for accents (accent @ ~12%). */
  accentDim: "rgba(0, 122, 255, 0.12)",

  /** App background (dark theme default). */
  bgApp: "#000000",
  /** Floating glass window background. */
  bgWindow: "rgba(28, 28, 30, 0.85)",
  /** Card / surface background. */
  bgCard: "rgba(255, 255, 255, 0.05)",

  textMain: "#ffffff",
  textMuted: "#ebebf5",
  textDim: "#8e8e93",

  glassBorder: "rgba(255, 255, 255, 0.15)",
  glassShadow: "0 20px 60px rgba(0, 0, 0, 0.7)",

  /** Semantic status colors. */
  success: "#34c759",
  warning: "#ff9500",
  danger: "#ff3b30",

  /** Document highlight colors. */
  highlightYellow: "rgba(251, 192, 45, 0.35)",
  highlightGreen: "rgba(56, 142, 60, 0.35)",
  highlightBlue: "rgba(25, 118, 210, 0.35)",
  highlightPink: "rgba(216, 27, 96, 0.35)",
} as const;

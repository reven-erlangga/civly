/**
 * Layout metrics for Civly.
 *
 * These constants define the dimensions of the main desktop chrome so they can
 * be tuned in one place. They mirror values currently hard-coded in the layout
 * components (`Navbar`, `Sidebar`, `WorkspaceArea`, `RightPanel`).
 */
export const layout = {
  /** Top navbar height. */
  navbarHeight: 64,

  /** Right panel width when expanded (desktop). */
  rightPanelWidth: 360,
  /** Right panel width on ≤1024px screens. */
  rightPanelWidthCompact: 340,
  /** Right panel width on ≤960px screens. */
  rightPanelWidthSmall: 300,
  /** Right panel as a fraction of viewport on mobile. */
  rightPanelMaxWidthVw: 85,

  /** Main workspace tab content padding. */
  contentPaddingDesktop: 40,
  contentPaddingLarge: 32,
  contentPaddingMedium: 24,
  contentPaddingSmall: 16,
  contentPaddingXSmall: 12,

  /** Breakpoints (px). */
  breakpoints: {
    md: 768,
    lg: 1024,
    xl: 1200,
    "2xl": 1440,
  },
} as const;

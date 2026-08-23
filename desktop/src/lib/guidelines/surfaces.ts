/**
 * Surface classes for glass-morphism cards and panels.
 *
 * These mirror the CSS classes defined in `app.css` but are exported as
 * constants for documentation and for contexts that need to build
 * surface classes programmatically. In Svelte markup, prefer the
 * `glass-card` / `floating-glass` CSS classes directly.
 */
export const surfaces = {
  /** Glass card with gradient background, blur, and elevation. */
  glassCard: "glass-card",

  /** Floating glass panel with blur and shadow. */
  floatingGlass: "floating-glass",

  /** Hide scrollbar utility. */
  noScrollbar: "no-scrollbar",

  /** Modal scroll container fix. */
  modalScroll: "modal-scroll",

  /** Performance-low mode class. */
  perfLow: "perf-low",
} as const;

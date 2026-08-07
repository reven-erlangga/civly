/**
 * Z-index scale for Civly.
 *
 * Centralizes stacking order so overlays, modals, toasts and the blocking
 * overlay never collide. Keep this monotonic; only add new levels when needed.
 */
export const zIndex = {
  /** Base content layer. */
  base: 0,

  /** Sticky headers / navbar. */
  header: 30,

  /** Right panel on compact screens (positioned overlay). */
  rightPanel: 50,

  /** Dropdowns / popup menus. */
  dropdown: 100,

  /** Modals and dialogs. */
  modal: 1000,

  /** Toasts / notifications. */
  toast: 2000,

  /** Full-screen blocking overlay (activation/permission/loading). */
  blockingOverlay: 999999,
} as const;

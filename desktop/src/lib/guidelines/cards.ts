/**
 * Card container classes for data tables, lists, and content panels.
 *
 * Usage:
 *   import { cards } from "$lib/guidelines";
 *   <div class={cards.dataTable}>...</div>
 */
export const cards = {
  /** Data table container — rounded, glass border, backdrop blur. */
  dataTable:
    "w-full rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50 backdrop-blur-md overflow-hidden shadow-sm",

  /** Content card — padded glass card. */
  contentCard:
    "glass-card p-5 rounded-[var(--radius-floating)] flex flex-col gap-4",

  /** Detail panel — floating glass with padding. */
  detailPanel:
    "floating-glass p-5 rounded-[var(--radius-floating)] flex flex-col gap-4",

  /** Empty state container — dashed border, centered. */
  emptyState:
    "flex flex-col items-center justify-center h-72 p-8 rounded-2xl border border-dashed border-[var(--glass-border)] bg-[var(--bg-card)]/20 text-center gap-3",

  /** Bordered card — bg-card with glass border, rounded. */
  borderedCard:
    "bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-[12px]",
} as const;

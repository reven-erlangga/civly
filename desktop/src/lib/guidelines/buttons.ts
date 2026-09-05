/**
 * Button design tokens for Civly.
 *
 * These constants mirror the variant/size class maps in
 * `src/lib/components/atoms/Button.svelte`. They are exported for documentation
 * and for contexts that need to build button-like classes programmatically.
 * In Svelte markup always prefer the `Button` atom; do not duplicate styles.
 */
export const buttons = {
  /** Base classes shared by every button variant. */
  baseClasses:
    "flex items-center justify-center gap-1.5 font-semibold transition-all duration-200 rounded-lg cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 border shrink-0",

  variants: {
    default:
      "border-[var(--glass-border)] text-[var(--text-muted)] hover:bg-[var(--accent)] hover:border-[var(--accent)] hover:text-white",
    primary: "bg-[var(--accent)] border-[var(--accent)] text-white hover:opacity-90",
    secondary: "border-[var(--glass-border)] text-[var(--text-main)] hover:bg-white/10",
    danger:
      "border-[var(--glass-border)] text-[var(--text-muted)] hover:bg-red-500/15 hover:border-red-500 hover:text-red-500",
    success:
      "border-[var(--glass-border)] text-[var(--text-muted)] hover:bg-emerald-500/15 hover:border-emerald-500 hover:text-emerald-500",
    ghost: "border-transparent text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text-main)]",
    dangerSolid:
      "bg-(--color-danger) hover:bg-(--color-danger-hover) border-none text-white min-w-[120px]",
    toolbarAction:
      "flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[calc(12px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors",
    pin: "!border-none !rounded-[12px] p-3 text-[calc(18px*var(--text-scale))] font-extrabold bg-[var(--bg-card)] text-[var(--text-main)] hover:bg-[var(--accent)]/10",
  },

  sizes: {
    sm: "h-[30px] min-w-[30px] px-2.5 text-[calc(11px*var(--text-scale))] rounded-md",
    md: "h-[34px] min-w-[34px] px-3 text-[calc(11.5px*var(--text-scale))]",
    lg: "h-[38px] min-w-[38px] px-4 text-[calc(13px*var(--text-scale))]",
  },

  /** Action button — 40px height, 12px radius, 700 weight. */
  actionBase:
    "h-10 px-4 rounded-xl text-[calc(13px*var(--text-scale))] font-bold transition-all duration-200",

  /** Action button ghost variant. */
  actionGhost:
    "h-10 px-4 rounded-xl text-[calc(13px*var(--text-scale))] font-bold transition-all duration-200 text-[var(--text-dim)] bg-transparent hover:text-[var(--text-main)] hover:bg-[var(--bg-card)]",

  /** Action button primary variant. */
  actionPrimary:
    "h-10 px-4 rounded-xl text-[calc(13px*var(--text-scale))] font-bold transition-all duration-200 text-white bg-[var(--accent)] shadow-[var(--shadow-accent-md)] disabled:opacity-55 disabled:cursor-not-allowed disabled:shadow-none",

  /** Drop zone action button. */
  dropAction:
    "px-[18px] py-2.5 rounded-xl text-[calc(13px*var(--text-scale))] font-[750] border-none bg-white/5 text-[inherit] cursor-pointer transition-all duration-200 hover:-translate-y-px hover:bg-white/10",

  /** Drop zone action button primary. */
  dropActionPrimary:
    "px-[18px] py-2.5 rounded-xl text-[calc(13px*var(--text-scale))] font-[750] border-none bg-[var(--accent)] text-white cursor-pointer transition-all duration-200 hover:-translate-y-px",

  /** Drop zone action button danger. */
  dropActionDanger:
    "px-[18px] py-2.5 rounded-xl text-[calc(13px*var(--text-scale))] font-[750] border-none bg-white/5 text-[var(--color-danger)] cursor-pointer transition-all duration-200 hover:-translate-y-px hover:bg-[color-mix(in_srgb,var(--color-danger)_10%,transparent)]",

  /** Gate backdrop button — primary with accent shadow. */
  gatePrimary:
    "bg-[var(--accent)] text-white rounded-(--radius-md) px-5 py-3 text-[calc(13.5px*var(--text-scale))] font-[750] flex items-center gap-2 transition-all duration-200 shadow-[var(--shadow-accent-sm)] hover:opacity-90 hover:-translate-y-px",

  /** Gate backdrop button — ghost with border. */
  gateGhost:
    "bg-transparent text-[var(--text-dim)] rounded-(--radius-md) px-4 py-3 text-[calc(13px*var(--text-scale))] font-[650] border border-(--glass-border) transition-all duration-200 hover:text-[var(--text-main)] hover:border-[var(--accent)]",

  /** Gate button — compact, for permission modals. */
  gateBtn:
    "px-3 py-2.5 rounded-xl bg-transparent border border-(--glass-border) text-(--text-main) text-[calc(12px*var(--text-scale))] font-black transition-(--transition) hover:-translate-y-px disabled:opacity-45 disabled:cursor-not-allowed disabled:translate-y-0",

  /** Gate button primary — accent background. */
  gateBtnPrimary:
    "px-3 py-2.5 rounded-xl bg-[var(--accent)] border border-[var(--accent)] text-white text-[calc(12px*var(--text-scale))] font-black transition-(--transition) hover:-translate-y-px disabled:opacity-45 disabled:cursor-not-allowed disabled:translate-y-0",
} as const;

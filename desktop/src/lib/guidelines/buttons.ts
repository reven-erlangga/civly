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
} as const;

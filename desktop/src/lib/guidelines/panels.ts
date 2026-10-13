/**
 * Gate / modal panel classes for full-screen overlays.
 *
 * Used by PermissionGateModal, ServerConfigModal, and similar
 * overlay components that need a backdrop + centered modal.
 *
 * Usage:
 *   import { panels } from "$lib/guidelines";
 *   <div class={panels.gateBackdrop}>
 *     <div class={panels.gateModal}>
 *       <div class={panels.gateHeader}>...</div>
 *       <div class={panels.gateBody}>...</div>
 *     </div>
 *   </div>
 */
export const panels = {
  /** Fixed fullscreen backdrop with blur overlay. */
  gateBackdrop:
    "fixed inset-0 bg-[var(--bg-app)] backdrop-blur-[10px] z-[999999] flex items-center justify-center p-6",

  /** Modal container — glass background, floating radius, shadow. */
  gateModal:
    "bg-(--bg-window) border border-(--glass-border) rounded-(--radius-floating) shadow-(--glass-shadow) overflow-hidden",

  /** Modal header — flex row with border-bottom separator. */
  gateHeader:
    "p-5 flex items-start justify-between gap-4 border-b border-(--glass-border)",

  /** Modal body — flex column with padding and gap. */
  gateBody: "p-4 flex flex-col gap-3",

  /** Title block — flex column for heading + subtitle. */
  titleBlock: "flex flex-col gap-1.5 min-w-0",

  /** Status pill — rounded, border, dynamic color via inline style. */
  pill: "text-[calc(11px*var(--text-scale))] font-extrabold px-2 py-1 rounded-full border border-(--glass-border) text-(--text-main) bg-white/6",

  /** Error message box — danger tinted background with border. */
  errorBox:
    "p-3 rounded-[14px] bg-[color-mix(in_srgb,var(--color-danger)_8%,transparent)] border border-[color-mix(in_srgb,var(--color-danger)_18%,transparent)] text-(--text-main) text-[calc(12px*var(--text-scale))] font-bold leading-relaxed whitespace-pre-wrap",

  /** Preference link button — ghost style with accent hover. */
  prefLink:
    "px-3 py-2 rounded-xl border border-(--glass-border) bg-transparent text-(--text-main) text-[calc(12px*var(--text-scale))] font-extrabold transition-(--transition) whitespace-nowrap hover:-translate-y-px hover:border-[rgba(0,122,255,0.35)] hover:bg-[rgba(0,122,255,0.08)]",

  /** Permission row — card with flex layout for label + actions. */
  permRow:
    "flex items-center justify-between gap-4 p-3.5 rounded-[14px] bg-(--bg-card) border border-(--glass-border)",

  /** Permission left section — flex column for title + desc + meta. */
  permLeft: "flex flex-col gap-1.5 min-w-0 flex-1",

  /** Permission actions — flex row for deny/allow buttons. */
  permActions: "flex gap-2 shrink-0",
} as const;

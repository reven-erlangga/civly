/**
 * Reusable text style classes for Civly.
 *
 * Every text class uses `var(--text-scale)` for accessibility scaling.
 * Import and spread into `class` attributes for consistency.
 *
 * Usage:
 *   import { text } from "$lib/guidelines";
 *   <h1 class="{text.pageTitle} m-0">Title</h1>
 *   <p class={text.subtitle}>Subtitle</p>
 */
export const text = {
  /** Large page title — 30px, black, tight tracking. */
  largeTitle:
    "text-[calc(30px*var(--text-scale))] font-black tracking-tight text-[var(--text-main)]",

  /** Page title — 24px, black, tight tracking. */
  pageTitle:
    "text-[calc(24px*var(--text-scale))] font-black text-[var(--text-main)] tracking-tight",

  /** Modal title / section display — 20px, extrabold, tight tracking. */
  modalTitle:
    "text-[calc(20px*var(--text-scale))] font-extrabold tracking-tight text-[var(--text-main)]",

  /** Section heading — 18px, extrabold. */
  sectionHeading:
    "text-[calc(18px*var(--text-scale))] font-extrabold text-[var(--text-main)]",

  /** Card heading — 15px, extrabold. */
  cardHeading:
    "text-[calc(15px*var(--text-scale))] font-extrabold text-[var(--text-main)]",

  /** Medium heading — 16px, extrabold. */
  mediumHeading:
    "text-[calc(16px*var(--text-scale))] font-extrabold text-[var(--text-main)]",

  /** Body large / subtitle body — 14px, medium, dim. */
  bodyLarge:
    "text-[calc(14px*var(--text-scale))] font-medium text-[var(--text-dim)]",

  /** Subtitle — 13px, medium, dim. */
  subtitle:
    "text-[calc(13px*var(--text-scale))] text-[var(--text-dim)] font-medium",

  /** Body text — 13px, muted. */
  body: "text-[calc(13px*var(--text-scale))] text-[var(--text-muted)]",

  /** Caption — 12px, dim. */
  caption: "text-[calc(12px*var(--text-scale))] text-[var(--text-dim)]",

  /** Danger warning message — 12.5px, bold, danger color. */
  dangerMessage:
    "text-[calc(12.5px*var(--text-scale))] font-bold text-[var(--color-danger)]",

  /** Small label — 11px, extrabold, uppercase, tracking. */
  label:
    "text-[calc(11px*var(--text-scale))] font-extrabold uppercase tracking-wider text-[var(--text-dim)]",

  /** Field label — 10px, extrabold, dim, uppercase, tracking. */
  fieldLabel:
    "text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider",

  /** Tiny badge text — 10px, extrabold, uppercase. */
  badge:
    "text-[calc(10px*var(--text-scale))] font-extrabold uppercase tracking-wide",
} as const;

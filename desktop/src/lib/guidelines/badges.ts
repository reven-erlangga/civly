/**
 * Dynamic status/priority pill badge classes.
 *
 * Used with inline style for dynamic colors.
 *
 * Usage:
 *   import { badges } from "$lib/guidelines";
 *   <span class={badges.dynamicPill} style="background: {color}20; color: {color}">Active</span>
 */
export const badges = {
  /** Dynamic pill with border — for status cards (ticket, procurement). */
  dynamicPill:
    "px-2 py-[3px] rounded-[6px] text-[calc(10px*var(--text-scale))] font-extrabold uppercase",

  /** Dynamic pill without border — for list cards. */
  dynamicPillCompact:
    "text-[calc(10px*var(--text-scale))] font-extrabold uppercase rounded-md px-2 py-0.5",
} as const;

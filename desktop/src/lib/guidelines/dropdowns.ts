/**
 * Dropdown menu classes for popup menus and selectors.
 *
 * Used by LanguageSelector, and any future dropdown component.
 *
 * Usage:
 *   import { dropdowns } from "$lib/guidelines";
 *   <div class={dropdowns.trigger}>...</div>
 *   <div class="{dropdowns.menu} floating-glass">...</div>
 *   <button class={dropdowns.item}>...</button>
 */
export const dropdowns = {
  /** Icon trigger button — 38px square, rounded, transparent. */
  trigger:
    "w-[38px] h-[38px] flex items-center justify-center rounded-xl border-none bg-transparent text-(--text-dim) cursor-pointer transition-colors duration-150 hover:bg-(--bg-card) hover:text-(--accent)",

  /** Dropdown menu — absolute positioned, glass background, rounded. */
  menu: "absolute top-[calc(100%+10px)] right-0 z-[1000] min-w-[170px] p-1.5 rounded-xl",

  /** Menu item — full width, flex row, rounded, hover state. */
  item: "w-full flex items-center justify-between gap-2 px-2.5 py-2 border-none rounded-lg bg-transparent text-(--text-main) text-[calc(12px*var(--text-scale))] font-bold cursor-pointer text-left transition-colors hover:bg-(--bg-card)",

  /** Menu item — active/selected state. */
  itemActive: "bg-(--accent-dim) text-(--accent)",
} as const;

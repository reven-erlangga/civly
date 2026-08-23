/**
 * Form input and control classes.
 *
 * Usage:
 *   import { forms } from "$lib/guidelines";
 *   <input class={forms.textInput} />
 *   <label class={forms.label}>Name</label>
 */
export const forms = {
  /** Standard text input — full width, rounded, glass border. */
  textInput:
    "w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60",

  /** Search input — with left padding for icon. */
  searchInput:
    "w-full h-[38px] pl-9 pr-3.5 text-[calc(13px*var(--text-scale))] font-semibold rounded-xl bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] placeholder:text-[var(--text-dim)] placeholder:opacity-60",

  /** Textarea — multi-line, no resize. */
  textArea:
    "w-full rounded-xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] p-3 text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60 resize-none",

  /** Form label — 12px bold. */
  label:
    "text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]",

  /** Field validation error — 11px red. */
  fieldError:
    "text-[calc(11px*var(--text-scale))] font-medium text-red-500",

  /** Settings input — for preference forms. */
  settingsInput:
    "flex-1 min-w-0 bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-[10px] px-3.5 py-2.5 text-[calc(13px*var(--text-scale))] text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_2px_var(--accent-dim)]",
} as const;

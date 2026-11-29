/**
 * Per-tab scroll memory for scroll containers owned by a page.
 *
 * The workspace only tracks its own `.tab-instance` container; inner
 * containers (e.g. the procurement detail) are destroyed when another tab
 * replaces them, so their offset has to be remembered explicitly.
 */
const scrollTops = new Map<string, number>();

/** Store the offset for a tab key. Zero offsets are kept as a reset marker. */
export function rememberScrollTop(key: string, top: number): void {
  if (!key) return;
  scrollTops.set(key, top > 0 ? top : 0);
}

/** Last known offset for a tab key (0 when never scrolled). */
export function getRememberedScrollTop(key: string): number {
  if (!key) return 0;
  return scrollTops.get(key) ?? 0;
}

export function forgetScrollTop(key: string): void {
  scrollTops.delete(key);
}

/**
 * Apply a remembered offset. Content often renders in stages (local data
 * first, relation data right after), so the element may still be shorter than
 * the target. Retry across roughly a second of frames and report whether the
 * offset was actually reached, so callers can keep trying as content grows.
 */
export function applyScrollTop(el: HTMLElement | null, top: number, attempts = 60): boolean {
  if (!el || top <= 0) return true;
  el.scrollTop = top;
  if (Math.abs(el.scrollTop - top) <= 2) return true;
  if (attempts > 0) {
    requestAnimationFrame(() => applyScrollTop(el, top, attempts - 1));
  }
  return false;
}

/** @internal Test helper to reset the memory between tests. */
export function _resetScrollMemory(): void {
  scrollTops.clear();
}

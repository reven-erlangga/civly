/**
 * DatePicker store — manages calendar navigation, date selection,
 * formatting, and click-outside handling.
 */
export class DatePickerStore {
    open = $state(false);
    viewDate = $state<Date>(new Date());
    popupPos = $state({ top: 0, left: 0 });

    private containerEl: HTMLElement | null = null;
    private popupEl: HTMLElement | null = null;
    private cleanupFns: (() => void)[] = [];

    bindContainer(el: HTMLElement | null) {
        this.containerEl = el;
    }

    bindPopup(el: HTMLElement | null) {
        this.popupEl = el;
    }

    toggle() {
        this.open = !this.open;
        if (this.open) this.updatePosition();
    }

    updatePosition() {
        if (!this.containerEl) return;
        const rect = this.containerEl.getBoundingClientRect();
        const w = 280;
        let left = rect.left;
        if (left + w > window.innerWidth - 8) left = Math.max(8, window.innerWidth - w - 8);
        this.popupPos = { top: rect.bottom + 6, left };
    }

    selectDate(d: Date, formatDate: (d: Date) => string, min: string, max: string, setValue: (v: string) => void, onchange: (v: string) => void) {
        const f = formatDate(d);
        if ((min && f < min) || (max && f > max)) return;
        setValue(f);
        onchange(f);
        this.open = false;
    }

    prevMonth() {
        this.viewDate = new Date(this.viewDate.getFullYear(), this.viewDate.getMonth() - 1, 1);
    }

    nextMonth() {
        this.viewDate = new Date(this.viewDate.getFullYear(), this.viewDate.getMonth() + 1, 1);
    }

    /** Attach click-outside, keydown, and scroll listeners. Returns cleanup. */
    attachCloseListeners(): () => void {
        const handlePointerDown = (e: MouseEvent) => {
            const target = e.target as Node;
            if (this.containerEl && this.containerEl.contains(target)) return;
            if (this.popupEl && this.popupEl.contains(target)) return;
            this.open = false;
        };

        const handleKeydown = (e: KeyboardEvent) => {
            if (e.key === "Escape") this.open = false;
        };

        const handleScrollOrResize = () => {
            if (this.open) {
                this.updatePosition();
            }
        };

        window.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeydown);
        window.addEventListener("scroll", handleScrollOrResize, true);
        window.addEventListener("resize", handleScrollOrResize);

        return () => {
            window.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeydown);
            window.removeEventListener("scroll", handleScrollOrResize, true);
            window.removeEventListener("resize", handleScrollOrResize);
        };
    }

    syncFromValue(value: string) {
        if (!value) return;
        const parts = value.split("-");
        if (parts.length !== 3) return;
        const y = Number(parts[0]), m = Number(parts[1]), day = Number(parts[2]);
        if (!y || !m || !day) return;
        this.viewDate = new Date(y, m - 1, day);
    }
}

/** Parse YYYY-MM-DD string to Date. */
export function parseDate(str: string): Date | null {
    const parts = str.split("-");
    if (parts.length !== 3) return null;
    const y = Number(parts[0]), m = Number(parts[1]), day = Number(parts[2]);
    if (!y || !m || !day) return null;
    return new Date(y, m - 1, day);
}

/** Format Date to YYYY-MM-DD. */
export function formatDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

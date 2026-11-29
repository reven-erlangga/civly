/**
 * Parse a picker value.
 *
 * Date-only strings ("YYYY-MM-DD") describe a calendar day, not a UTC instant:
 * `new Date("2026-11-29")` is UTC midnight, which is the previous day in any
 * timezone west of UTC. Parse the parts locally instead.
 */
function parsePickerDate(value: string): Date {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (dateOnly) {
        return new Date(
            Number(dateOnly[1]),
            Number(dateOnly[2]) - 1,
            Number(dateOnly[3]),
        );
    }
    return new Date(value);
}

/**
 * DateTimePicker store — manages calendar navigation, date/time selection,
 * range handling, presets, and click-outside/scroll listeners.
 */
export class DateTimePickerStore {
    isOpen = $state(false);
    popupStyle = $state<Record<string, string>>({});

    // Date navigation
    currentMonth = $state(new Date().getMonth());
    currentYear = $state(new Date().getFullYear());

    // Selected values
    selectedDate = $state<Date | null>(null);
    selectedTime = $state("09:00");
    rangeStart = $state<Date | null>(null);
    rangeEnd = $state<Date | null>(null);
    hoverDate = $state<Date | null>(null);

    private triggerEl: HTMLButtonElement | null = null;
    private dropdownEl: HTMLDivElement | null = null;

    bindTrigger(el: HTMLButtonElement | null) {
        this.triggerEl = el;
    }

    bindDropdown(el: HTMLDivElement | null) {
        this.dropdownEl = el;
    }

    updatePopupPosition(align: "left" | "right") {
        if (!this.triggerEl) return;
        const rect = this.triggerEl.getBoundingClientRect();
        const w = 360;
        if (align === "right") {
            this.popupStyle = {
                top: `${rect.bottom + 8}px`,
                right: `${Math.max(8, window.innerWidth - rect.right)}px`,
            };
        } else {
            this.popupStyle = {
                top: `${rect.bottom + 8}px`,
                left: `${Math.max(8, Math.min(rect.left, window.innerWidth - w - 8))}px`,
            };
        }
    }

    nextMonth() {
        if (this.currentMonth === 11) {
            this.currentMonth = 0;
            this.currentYear += 1;
        } else {
            this.currentMonth += 1;
        }
    }

    prevMonth() {
        if (this.currentMonth === 0) {
            this.currentMonth = 11;
            this.currentYear -= 1;
        } else {
            this.currentMonth -= 1;
        }
    }

    handleCellClick(date: Date, mode: string, updateValue: () => void) {
        if (mode === "date" || mode === "datetime") {
            this.selectedDate = date;
            updateValue();
            if (mode === "date") this.isOpen = false;
        } else if (mode === "daterange" || mode === "datetimerange") {
            if (!this.rangeStart || (this.rangeStart && this.rangeEnd)) {
                this.rangeStart = date;
                this.rangeEnd = null;
                this.hoverDate = null;
            } else if (this.rangeStart && !this.rangeEnd) {
                if (date < this.rangeStart) {
                    this.rangeStart = date;
                } else {
                    this.rangeEnd = date;
                    updateValue();
                    if (mode === "daterange") this.isOpen = false;
                }
            }
        }
    }

    handleCellMouseEnter(date: Date) {
        if (this.rangeStart && !this.rangeEnd) {
            this.hoverDate = date;
        }
    }

    isSameDay(d1: Date | null, d2: Date): boolean {
        if (!d1) return false;
        return d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear();
    }

    isBetween(date: Date): boolean {
        if (this.rangeStart && this.rangeEnd) {
            return date > this.rangeStart && date < this.rangeEnd;
        }
        if (this.rangeStart && this.hoverDate && !this.rangeEnd) {
            return date > this.rangeStart && date <= this.hoverDate;
        }
        return false;
    }

    handleTimeChange(e: Event) {
        this.selectedTime = (e.target as HTMLInputElement).value;
    }

    /** Set the time from explicit hour/minute values (custom selector). */
    setTimeParts(hour: number, minute: number) {
        const pad = (n: number) => String(n).padStart(2, "0");
        this.selectedTime = `${pad(hour)}:${pad(minute)}`;
    }

    selectPreset(type: "today" | "yesterday" | "last7" | "thismonth", updateValue: () => void) {
        const end = new Date();
        let start = new Date();

        if (type === "yesterday") {
            start.setDate(end.getDate() - 1);
            end.setDate(end.getDate() - 1);
        } else if (type === "last7") {
            start.setDate(end.getDate() - 6);
        } else if (type === "thismonth") {
            start = new Date(end.getFullYear(), end.getMonth(), 1);
        }

        this.rangeStart = start;
        this.rangeEnd = end;
        this.currentMonth = end.getMonth();
        this.currentYear = end.getFullYear();
        updateValue();
        this.isOpen = false;
    }

    /** Attach close listeners. Returns cleanup function. */
    attachCloseListeners(): () => void {
        const handleClickOutside = (e: MouseEvent) => {
            if (this.isOpen && this.dropdownEl && !this.dropdownEl.contains(e.target as Node) && this.triggerEl && !this.triggerEl.contains(e.target as Node)) {
                this.isOpen = false;
            }
        };
        const handleScroll = (e: Event) => {
            if (!this.isOpen) return;
            // Scrolling inside the popup (the time selector columns) must not
            // dismiss it; only an outer scroll (page/modal) closes the picker.
            const target = e.target as Node | null;
            if (this.dropdownEl && target && this.dropdownEl.contains(target)) return;
            this.isOpen = false;
        };
        window.addEventListener("mousedown", handleClickOutside);
        window.addEventListener("scroll", handleScroll, true);
        return () => {
            window.removeEventListener("mousedown", handleClickOutside);
            window.removeEventListener("scroll", handleScroll, true);
        };
    }

    /** Initialize from prop values. */
    initFromProps(value: string | null, valueStart: string | null, valueEnd: string | null, mode: string) {
        if (value && (mode === "date" || mode === "datetime")) {
            const parsed = parsePickerDate(value);
            if (!isNaN(parsed.getTime())) {
                this.selectedDate = parsed;
                this.currentMonth = parsed.getMonth();
                this.currentYear = parsed.getFullYear();
                // Keep the time in sync for datetime pickers, otherwise the
                // selector resets to 09:00 and overwrites the stored time.
                if (mode === "datetime") this.setTimeParts(parsed.getHours(), parsed.getMinutes());
            }
        }
        if (value && mode === "time") {
            this.selectedTime = value;
        }
        if (valueStart) {
            const parsed = parsePickerDate(valueStart);
            if (!isNaN(parsed.getTime())) this.rangeStart = parsed;
        }
        if (valueEnd) {
            const parsed = parsePickerDate(valueEnd);
            if (!isNaN(parsed.getTime())) this.rangeEnd = parsed;
        }
    }
}

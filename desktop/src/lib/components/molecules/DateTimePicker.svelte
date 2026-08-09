<script lang="ts">
    import { onMount } from "svelte";
    import { t } from "$lib/utils/i18n";
    import { fly } from "svelte/transition";
    import { cubicOut } from "svelte/easing";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";

    interface Props {
        mode?: "date" | "time" | "datetime" | "daterange" | "datetimerange";
        value?: string | null;            // ISO String or "HH:MM"
        valueStart?: string | null;       // ISO String
        valueEnd?: string | null;         // ISO String
        placeholder?: string;
        disabled?: boolean;
        label?: string;
        align?: "left" | "right";
        onSelect?: (val: { single?: string | null, start?: string | null, end?: string | null }) => void;
    }

    let {
        mode = "date",
        value = $bindable(null),
        valueStart = $bindable(null),
        valueEnd = $bindable(null),
        placeholder = "",
        disabled = false,
        label = "",
        align = "left",
        onSelect
    }: Props = $props();

    // UI States
    let isOpen = $state(false);
    let dropdownEl = $state<HTMLDivElement | null>(null);
    let triggerEl = $state<HTMLButtonElement | null>(null);
    let popupStyle = $state<Record<string, string>>({});

    function portal(node: HTMLElement) {
        document.body.appendChild(node);
        return {
            destroy() {
                if (node.parentNode === document.body) {
                    document.body.removeChild(node);
                }
            },
        };
    }

    // Position the popup at the trigger, above modals (which start at z 1000000)
    $effect(() => {
        if (isOpen && triggerEl) {
            const rect = triggerEl.getBoundingClientRect();
            const w = 360;
            if (align === "right") {
                popupStyle = {
                    top: `${rect.bottom + 8}px`,
                    right: `${Math.max(8, window.innerWidth - rect.right)}px`,
                };
            } else {
                popupStyle = {
                    top: `${rect.bottom + 8}px`,
                    left: `${Math.max(8, Math.min(rect.left, window.innerWidth - w - 8))}px`,
                };
            }
        }
    });

    // Date navigation states
    let today = new Date();
    let currentMonth = $state(today.getMonth());
    let currentYear = $state(today.getFullYear());

    // Selected internal values
    let selectedDate = $state<Date | null>(null);
    let selectedTime = $state("09:00");
    let rangeStart = $state<Date | null>(null);
    let rangeEnd = $state<Date | null>(null);
    let hoverDate = $state<Date | null>(null);

    // Initializer
    $effect(() => {
        if (value && (mode === "date" || mode === "datetime")) {
            const parsed = new Date(value);
            if (!isNaN(parsed.getTime())) {
                selectedDate = parsed;
                currentMonth = parsed.getMonth();
                currentYear = parsed.getFullYear();
            }
        }
        if (value && mode === "time") {
            selectedTime = value;
        }
        if (valueStart) {
            const parsed = new Date(valueStart);
            if (!isNaN(parsed.getTime())) rangeStart = parsed;
        }
        if (valueEnd) {
            const parsed = new Date(valueEnd);
            if (!isNaN(parsed.getTime())) rangeEnd = parsed;
        }
    });

    // Calendar Calculations
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const weekdays = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

    const calendarCells = $derived.by(() => {
        const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

        const cells = [];

        // Previous Month padding
        for (let i = firstDayOfMonth - 1; i >= 0; i--) {
            cells.push({
                date: new Date(currentYear, currentMonth - 1, daysInPrevMonth - i),
                isCurrentMonth: false
            });
        }

        // Current Month days
        for (let i = 1; i <= daysInMonth; i++) {
            cells.push({
                date: new Date(currentYear, currentMonth, i),
                isCurrentMonth: true
            });
        }

        // Next Month padding
        const remaining = 42 - cells.length;
        for (let i = 1; i <= remaining; i++) {
            cells.push({
                date: new Date(currentYear, currentMonth + 1, i),
                isCurrentMonth: false
            });
        }

        return cells;
    });

    function nextMonth() {
        if (currentMonth === 11) {
            currentMonth = 0;
            currentYear += 1;
        } else {
            currentMonth += 1;
        }
    }

    function prevMonth() {
        if (currentMonth === 0) {
            currentMonth = 11;
            currentYear -= 1;
        } else {
            currentMonth -= 1;
        }
    }

    // Date Interaction Handler
    function handleCellClick(date: Date) {
        if (mode === "date" || mode === "datetime") {
            selectedDate = date;
            updateValue();
            if (mode === "date") isOpen = false;
        } else if (mode === "daterange" || mode === "datetimerange") {
            if (!rangeStart || (rangeStart && rangeEnd)) {
                rangeStart = date;
                rangeEnd = null;
                hoverDate = null;
            } else if (rangeStart && !rangeEnd) {
                if (date < rangeStart) {
                    rangeStart = date;
                } else {
                    rangeEnd = date;
                    updateValue();
                    if (mode === "daterange") isOpen = false;
                }
            }
        }
    }

    function handleCellMouseEnter(date: Date) {
        if (rangeStart && !rangeEnd) {
            hoverDate = date;
        }
    }

    // Helper functions to evaluate cell active/highlight states
    function isSameDay(d1: Date | null, d2: Date) {
        if (!d1) return false;
        return d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear();
    }

    function isBetween(date: Date) {
        if (rangeStart && rangeEnd) {
            return date > rangeStart && date < rangeEnd;
        }
        if (rangeStart && hoverDate && !rangeEnd) {
            return date > rangeStart && date <= hoverDate;
        }
        return false;
    }

    // Value Updater
    function updateValue() {
        if (mode === "date" && selectedDate) {
            value = selectedDate.toISOString().split("T")[0];
            onSelect?.({ single: value });
        } else if (mode === "datetime" && selectedDate) {
            const [h, m] = selectedTime.split(":");
            const dateWithTime = new Date(selectedDate);
            dateWithTime.setHours(parseInt(h || "9"), parseInt(m || "0"), 0, 0);
            value = dateWithTime.toISOString();
            onSelect?.({ single: value });
        } else if (mode === "time") {
            value = selectedTime;
            onSelect?.({ single: value });
        } else if (mode === "daterange" && rangeStart && rangeEnd) {
            valueStart = rangeStart.toISOString().split("T")[0];
            valueEnd = rangeEnd.toISOString().split("T")[0];
            onSelect?.({ start: valueStart, end: valueEnd });
        }
    }

    // Time input handler
    function handleTimeChange(e: Event) {
        selectedTime = (e.target as HTMLInputElement).value;
        updateValue();
    }

    // Quick Presets
    function selectPreset(type: "today" | "yesterday" | "last7" | "thismonth") {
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

        rangeStart = start;
        rangeEnd = end;
        currentMonth = end.getMonth();
        currentYear = end.getFullYear();
        updateValue();
        isOpen = false;
    }

    // Formatted Input Value for the UI Button
    const displayValue = $derived.by(() => {
        if (mode === "date" && value) {
            return value;
        }
        if (mode === "datetime" && value) {
            const d = new Date(value);
            return `${d.toLocaleDateString("id-ID")} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        }
        if (mode === "time" && value) {
            return value;
        }
        if (mode === "daterange" && valueStart && valueEnd) {
            return `${valueStart} s/d ${valueEnd}`;
        }
        return placeholder || t('date.selectDate') + '...';
    });

    // Close on click outside
    onMount(() => {
        function handleClickOutside(e: MouseEvent) {
            if (isOpen && dropdownEl && !dropdownEl.contains(e.target as Node) && triggerEl && !triggerEl.contains(e.target as Node)) {
                isOpen = false;
            }
        }
        // Close when the page scrolls so the popup never floats detached
        function handleScroll() {
            if (isOpen) isOpen = false;
        }
        window.addEventListener("mousedown", handleClickOutside);
        window.addEventListener("scroll", handleScroll, true);
        return () => {
            window.removeEventListener("mousedown", handleClickOutside);
            window.removeEventListener("scroll", handleScroll, true);
        };
    });
</script>

<div class="relative w-full flex flex-col gap-1.5">
    {#if label}
        <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">{label}</span>
    {/if}

    <button
        bind:this={triggerEl}
        type="button"
        onclick={() => !disabled && (isOpen = !isOpen)}
        class="w-full h-[38px] bg-(--bg-card) border-[1.5px] border-(--glass-border) rounded-[10px] px-3.5 text-[calc(13px*var(--text-scale))] font-bold text-(--text-main) outline-none flex items-center justify-between transition-all hover:bg-black/5 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        {disabled}
    >
        <span>{displayValue}</span>
        <span class="text-(--text-dim)"><DynamicIcon name={mode === "time" ? "clock" : "calendar"} size={14} /></span>
    </button>

    {#if isOpen}
        <div
            bind:this={dropdownEl}
            use:portal
            transition:fly={{ y: 8, duration: 150, easing: cubicOut }}
            class="bg-(--bg-window) border border-(--glass-border) rounded-[12px] p-4 shadow-2xl flex gap-4 min-w-[320px] select-none"
            style="position: fixed; z-index: 1100000; {popupStyle.top ? `top: ${popupStyle.top};` : ''} {popupStyle.left ? `left: ${popupStyle.left};` : ''} {popupStyle.right ? `right: ${popupStyle.right};` : ''}"
        >
            <!-- Presets Sidebar (Daterange Mode only) -->
            {#if mode === "daterange" || mode === "datetimerange"}
                <div class="flex flex-col gap-2 pr-4 border-r border-(--glass-border) justify-center">
                    <button class="px-3 py-1.5 text-left text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-main) rounded-[6px] hover:bg-black/5" onclick={() => selectPreset("today")}>Hari Ini</button>
                    <button class="px-3 py-1.5 text-left text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-main) rounded-[6px] hover:bg-black/5" onclick={() => selectPreset("yesterday")}>Kemarin</button>
                    <button class="px-3 py-1.5 text-left text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-main) rounded-[6px] hover:bg-black/5" onclick={() => selectPreset("last7")}>7 Hari Terakhir</button>
                    <button class="px-3 py-1.5 text-left text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-main) rounded-[6px] hover:bg-black/5" onclick={() => selectPreset("thismonth")}>Bulan Ini</button>
                </div>
            {/if}

            <!-- Main Calendar Panel -->
            {#if mode !== "time"}
                <div class="flex-1 flex flex-col gap-3">
                    <!-- Navigation Header -->
                    <div class="flex items-center justify-between pb-2 border-b border-(--glass-border)">
                        <button type="button" class="p-1 rounded-[6px] hover:bg-black/5 cursor-pointer text-(--text-main)" onclick={prevMonth}>
                            <DynamicIcon name="chevron-left" size={16} />
                        </button>
                        <span class="text-[calc(13px*var(--text-scale))] font-black text-(--text-main)">{months[currentMonth]} {currentYear}</span>
                        <button type="button" class="p-1 rounded-[6px] hover:bg-black/5 cursor-pointer text-(--text-main)" onclick={nextMonth}>
                            <DynamicIcon name="chevron-right" size={16} />
                        </button>
                    </div>

                    <!-- Weekday Header -->
                    <div class="grid grid-cols-7 gap-1 text-center text-[calc(10px*var(--text-scale))] font-extrabold text-(--text-dim)">
                        {#each weekdays as day}
                            <span class="w-8 py-1">{day}</span>
                        {/each}
                    </div>

                    <!-- Days Grid -->
                    <div class="grid grid-cols-7 gap-1">
                        {#each calendarCells as cell}
                            {@const active = isSameDay(selectedDate, cell.date) || isSameDay(rangeStart, cell.date) || isSameDay(rangeEnd, cell.date)}
                            {@const range = isBetween(cell.date)}
                            <button
                                type="button"
                                class="w-8 h-8 rounded-[8px] flex items-center justify-center text-[calc(12px*var(--text-scale))] font-bold transition-all relative cursor-pointer {active ? 'bg-(--accent) text-white' : range ? 'bg-(--accent-dim) text-(--accent)' : cell.isCurrentMonth ? 'text-(--text-main) hover:bg-black/5' : 'text-(--text-dim) hover:bg-black/5'}"
                                onclick={() => handleCellClick(cell.date)}
                                onmouseenter={() => handleCellMouseEnter(cell.date)}
                            >
                                {cell.date.getDate()}
                            </button>
                        {/each}
                    </div>

                    <!-- Embedded Time Picker (DateTime Mode only) -->
                    {#if mode === "datetime" || mode === "datetimerange"}
                        <div class="flex items-center justify-between pt-3 border-t border-(--glass-border) mt-1">
                            <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-dim)">PILIH WAKTU</span>
                            <input
                                type="time"
                                value={selectedTime}
                                onchange={handleTimeChange}
                                class="h-[28px] bg-(--bg-card) border border-(--glass-border) rounded-[6px] px-2 text-[calc(12px*var(--text-scale))] font-bold text-(--text-main) outline-none"
                            />
                        </div>
                    {/if}
                </div>
            {:else}
                <!-- Time Mode only Panel -->
                <div class="flex flex-col items-center gap-3">
                    <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-dim)">PILIH WAKTU</span>
                    <input
                        type="time"
                        value={selectedTime}
                        onchange={handleTimeChange}
                        class="h-[38px] bg-(--bg-card) border border-(--glass-border) rounded-[10px] px-3 text-[calc(14px*var(--text-scale))] font-bold text-(--text-main) outline-none"
                    />
                </div>
            {/if}
        </div>
    {/if}
</div>

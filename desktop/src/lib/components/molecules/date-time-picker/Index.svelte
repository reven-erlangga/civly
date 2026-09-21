<script lang="ts">
    import { onMount } from "svelte";
    import { t } from "$lib/utils/i18n";
    import { fly } from "svelte/transition";
    import { cubicOut } from "svelte/easing";
    import { DynamicIcon } from "$lib/components/atoms";
    import { portal } from "$lib/utils/portal";
    import { DateTimePickerStore } from "./date-time-picker.store.svelte";

    interface Props {
        mode?: "date" | "time" | "datetime" | "daterange" | "datetimerange";
        value?: string | null;
        valueStart?: string | null;
        valueEnd?: string | null;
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

    const store = new DateTimePickerStore();

    // Calendar Calculations
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const weekdays = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

    const calendarCells = $derived.by(() => {
        const firstDayOfMonth = new Date(store.currentYear, store.currentMonth, 1).getDay();
        const daysInMonth = new Date(store.currentYear, store.currentMonth + 1, 0).getDate();
        const daysInPrevMonth = new Date(store.currentYear, store.currentMonth, 0).getDate();

        const cells = [];

        for (let i = firstDayOfMonth - 1; i >= 0; i--) {
            cells.push({
                date: new Date(store.currentYear, store.currentMonth - 1, daysInPrevMonth - i),
                isCurrentMonth: false
            });
        }

        for (let i = 1; i <= daysInMonth; i++) {
            cells.push({
                date: new Date(store.currentYear, store.currentMonth, i),
                isCurrentMonth: true
            });
        }

        const remaining = 42 - cells.length;
        for (let i = 1; i <= remaining; i++) {
            cells.push({
                date: new Date(store.currentYear, store.currentMonth + 1, i),
                isCurrentMonth: false
            });
        }

        return cells;
    });

    function updateValue() {
        if (mode === "date" && store.selectedDate) {
            value = store.selectedDate.toISOString().split("T")[0];
            onSelect?.({ single: value });
        } else if (mode === "datetime" && store.selectedDate) {
            const [h, m] = store.selectedTime.split(":");
            const dateWithTime = new Date(store.selectedDate);
            dateWithTime.setHours(parseInt(h || "9"), parseInt(m || "0"), 0, 0);
            value = dateWithTime.toISOString();
            onSelect?.({ single: value });
        } else if (mode === "time") {
            value = store.selectedTime;
            onSelect?.({ single: value });
        } else if (mode === "daterange" && store.rangeStart && store.rangeEnd) {
            valueStart = store.rangeStart.toISOString().split("T")[0];
            valueEnd = store.rangeEnd.toISOString().split("T")[0];
            onSelect?.({ start: valueStart, end: valueEnd });
        }
    }

    function handleTimeChange(e: Event) {
        store.handleTimeChange(e);
        updateValue();
    }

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

    // Initializer
    $effect(() => {
        store.initFromProps(value, valueStart, valueEnd, mode);
    });

    // Position popup
    $effect(() => {
        if (store.isOpen) {
            store.updatePopupPosition(align);
        }
    });

    let triggerEl = $state<HTMLButtonElement | null>(null);
    let dropdownEl = $state<HTMLDivElement | null>(null);

    $effect(() => {
        if (triggerEl) store.bindTrigger(triggerEl);
    });

    $effect(() => {
        if (dropdownEl) store.bindDropdown(dropdownEl);
    });

    // Close on click outside
    onMount(() => {
        return store.attachCloseListeners();
    });
</script>

<div class="relative w-full flex flex-col gap-1.5">
    {#if label}
        <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">{label}</span>
    {/if}

    <button
        bind:this={triggerEl}
        type="button"
        onclick={() => !disabled && (store.isOpen = !store.isOpen)}
        class="w-full h-[38px] bg-(--bg-card) border-[1.5px] border-(--glass-border) rounded-[10px] px-3.5 text-[calc(13px*var(--text-scale))] font-bold text-(--text-main) outline-none flex items-center justify-between transition-all hover:bg-black/5 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        {disabled}
    >
        <span>{displayValue}</span>
        <span class="text-(--text-dim)"><DynamicIcon name={mode === "time" ? "clock" : "calendar"} size={14} /></span>
    </button>

    {#if store.isOpen}
        <div
            bind:this={dropdownEl}
            use:portal
            transition:fly={{ y: 8, duration: 150, easing: cubicOut }}
            class="bg-(--bg-window) border border-(--glass-border) rounded-[12px] p-4 shadow-2xl flex gap-4 min-w-[320px] select-none"
            style="position: fixed; z-index: 1100000; {store.popupStyle.top ? `top: ${store.popupStyle.top};` : ''} {store.popupStyle.left ? `left: ${store.popupStyle.left};` : ''} {store.popupStyle.right ? `right: ${store.popupStyle.right};` : ''}"
        >
            <!-- Presets Sidebar (Daterange Mode only) -->
            {#if mode === "daterange" || mode === "datetimerange"}
                <div class="flex flex-col gap-2 pr-4 border-r border-(--glass-border) justify-center">
                    <button class="px-3 py-1.5 text-left text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-main) rounded-[6px] hover:bg-black/5" onclick={() => store.selectPreset("today", updateValue)}>Hari Ini</button>
                    <button class="px-3 py-1.5 text-left text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-main) rounded-[6px] hover:bg-black/5" onclick={() => store.selectPreset("yesterday", updateValue)}>Kemarin</button>
                    <button class="px-3 py-1.5 text-left text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-main) rounded-[6px] hover:bg-black/5" onclick={() => store.selectPreset("last7", updateValue)}>7 Hari Terakhir</button>
                    <button class="px-3 py-1.5 text-left text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-main) rounded-[6px] hover:bg-black/5" onclick={() => store.selectPreset("thismonth", updateValue)}>Bulan Ini</button>
                </div>
            {/if}

            <!-- Main Calendar Panel -->
            {#if mode !== "time"}
                <div class="flex-1 flex flex-col gap-3">
                    <!-- Navigation Header -->
                    <div class="flex items-center justify-between pb-2 border-b border-(--glass-border)">
                        <button type="button" class="p-1 rounded-[6px] hover:bg-black/5 cursor-pointer text-(--text-main)" onclick={() => store.prevMonth()}>
                            <DynamicIcon name="chevron-left" size={16} />
                        </button>
                        <span class="text-[calc(13px*var(--text-scale))] font-black text-(--text-main)">{months[store.currentMonth]} {store.currentYear}</span>
                        <button type="button" class="p-1 rounded-[6px] hover:bg-black/5 cursor-pointer text-(--text-main)" onclick={() => store.nextMonth()}>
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
                            {@const active = store.isSameDay(store.selectedDate, cell.date) || store.isSameDay(store.rangeStart, cell.date) || store.isSameDay(store.rangeEnd, cell.date)}
                            {@const range = store.isBetween(cell.date)}
                            <button
                                type="button"
                                class="w-8 h-8 rounded-[8px] flex items-center justify-center text-[calc(12px*var(--text-scale))] font-bold transition-all relative cursor-pointer {active ? 'bg-(--accent) text-white' : range ? 'bg-(--accent-dim) text-(--accent)' : cell.isCurrentMonth ? 'text-(--text-main) hover:bg-black/5' : 'text-(--text-dim) hover:bg-black/5'}"
                                onclick={() => store.handleCellClick(cell.date, mode, updateValue)}
                                onmouseenter={() => store.handleCellMouseEnter(cell.date)}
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
                                value={store.selectedTime}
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
                        value={store.selectedTime}
                        onchange={handleTimeChange}
                        class="h-[38px] bg-(--bg-card) border border-(--glass-border) rounded-[10px] px-3 text-[calc(14px*var(--text-scale))] font-bold text-(--text-main) outline-none"
                    />
                </div>
            {/if}
        </div>
    {/if}
</div>

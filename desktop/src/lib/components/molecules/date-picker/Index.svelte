<script lang="ts">
    import { fade, fly } from "svelte/transition";
    import { CalendarDays, ChevronLeft, ChevronRight } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import { portal } from "$lib/utils/portal";
    import { DatePickerStore, parseDate, formatDate } from "./date-picker.store.svelte";

    interface Props {
        value?: string; // YYYY-MM-DD
        label?: string;
        placeholder?: string;
        disabled?: boolean;
        min?: string;
        max?: string;
        onchange?: (value: string) => void;
    }

    let {
        value = $bindable(""),
        label = "",
        placeholder = "",
        disabled = false,
        min = "",
        max = "",
        onchange = () => {},
    }: Props = $props();

    const store = new DatePickerStore();

    const monthNames = [
        t("date.month1"), t("date.month2"), t("date.month3"), t("date.month4"),
        t("date.month5"), t("date.month6"), t("date.month7"), t("date.month8"),
        t("date.month9"), t("date.month10"), t("date.month11"), t("date.month12"),
    ];
    const dayNames = [
        t("date.day0"), t("date.day1"), t("date.day2"), t("date.day3"),
        t("date.day4"), t("date.day5"), t("date.day6"),
    ];

    const viewTitle = $derived(
        `${monthNames[store.viewDate.getMonth()]} ${store.viewDate.getFullYear()}`
    );

    const daysInMonth = $derived(
        new Date(store.viewDate.getFullYear(), store.viewDate.getMonth() + 1, 0).getDate()
    );
    const firstWeekday = $derived(
        (new Date(store.viewDate.getFullYear(), store.viewDate.getMonth(), 1).getDay() + 6) % 7
    );
    const daysInPrevMonth = $derived(
        new Date(store.viewDate.getFullYear(), store.viewDate.getMonth(), 0).getDate()
    );

    const cells = $derived.by(() => {
        const list: { date: Date; inMonth: boolean; disabled: boolean }[] = [];
        for (let i = firstWeekday - 1; i >= 0; i--) {
            list.push({
                date: new Date(store.viewDate.getFullYear(), store.viewDate.getMonth() - 1, daysInPrevMonth - i),
                inMonth: false,
                disabled: false,
            });
        }
        for (let d = 1; d <= daysInMonth; d++) {
            list.push({
                date: new Date(store.viewDate.getFullYear(), store.viewDate.getMonth(), d),
                inMonth: true,
                disabled: false,
            });
        }
        const remaining = 42 - list.length;
        for (let d = 1; d <= remaining; d++) {
            list.push({
                date: new Date(store.viewDate.getFullYear(), store.viewDate.getMonth() + 1, d),
                inMonth: false,
                disabled: false,
            });
        }
        return list.map((c) => {
            const f = formatDate(c.date);
            const belowMin = min ? f < min : false;
            const aboveMax = max ? f > max : false;
            return { ...c, disabled: belowMin || aboveMax };
        });
    });

    const todayStr = $derived(formatDate(new Date()));

    $effect(() => {
        if (store.open) return store.attachCloseListeners();
    });

    $effect(() => {
        store.syncFromValue(value);
    });

    const inputId = `dp-${Math.random().toString(36).slice(2, 8)}`;
    let containerEl = $state<HTMLElement | null>(null);
    let popupEl = $state<HTMLElement | null>(null);

    $effect(() => {
        if (containerEl) store.bindContainer(containerEl);
    });

    $effect(() => {
        if (popupEl) store.bindPopup(popupEl);
    });
</script>

<div class="date-picker" bind:this={containerEl}>
    {#if label}
        <label class="dp-label" for={inputId}>{label}</label>
    {/if}
    <button
        type="button"
        id={inputId}
        class="dp-trigger"
        class:has-value={!!value}
        disabled={disabled}
        onclick={() => store.toggle()}
        aria-haspopup="dialog"
        aria-expanded={store.open}
    >
        <span class="dp-trigger-icon"><CalendarDays size={16} /></span>
        <span class="dp-trigger-text">{value || placeholder || t("date.selectDate")}</span>
    </button>

    {#if store.open}
        <div
            bind:this={popupEl}
            use:portal
            class="dp-popup floating-glass"
            style="top: {store.popupPos.top}px; left: {store.popupPos.left}px;"
            transition:fly={{ y: 6, duration: 150, opacity: 0 }}
            role="dialog"
            aria-label={t("date.calendar")}
        >
            <div class="dp-header">
                <button type="button" class="dp-nav" onclick={() => store.prevMonth()} aria-label={t("date.prevMonth")}><ChevronLeft size={16} /></button>
                <span class="dp-title">{viewTitle}</span>
                <button type="button" class="dp-nav" onclick={() => store.nextMonth()} aria-label={t("date.nextMonth")}><ChevronRight size={16} /></button>
            </div>

            <div class="dp-weekdays">
                {#each dayNames as name}
                    <span class="dp-weekday">{name}</span>
                {/each}
            </div>

            <div class="dp-grid">
                {#each cells as cell}
                    <button
                        type="button"
                        class="dp-day"
                        class:in-month={cell.inMonth}
                        class:selected={value === formatDate(cell.date)}
                        class:today={formatDate(cell.date) === todayStr}
                        class:muted={!cell.inMonth}
                        disabled={cell.disabled}
                        onclick={() => store.selectDate(cell.date, formatDate, min, max, (v) => value = v, onchange)}
                    >
                        {cell.date.getDate()}
                    </button>
                {/each}
            </div>
        </div>
    {/if}
</div>

<style>
    .date-picker {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    .dp-label {
        font-size: calc(12px*var(--text-scale));
        font-weight: 700;
        color: var(--text-main);
    }
    .dp-trigger {
        width: 100%;
        height: 38px;
        padding: 0 12px;
        display: flex;
        align-items: center;
        gap: 8px;
        border-radius: 10px;
        border: 1.5px solid var(--glass-border);
        background: var(--bg-card);
        color: var(--text-main);
        font-size: calc(13px*var(--text-scale));
        font-weight: 600;
        outline: none;
        cursor: pointer;
        box-sizing: border-box;
        transition: border-color 0.15s, box-shadow 0.15s;
    }
    .dp-trigger:hover { border-color: var(--text-dim); }
    .dp-trigger:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-dim); }
    .dp-trigger:disabled { opacity: 0.5; cursor: not-allowed; }
    .dp-trigger.has-value { color: var(--text-main); }
    .dp-trigger-icon { color: var(--text-dim); display: flex; }
    .dp-trigger-text { flex: 1; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .dp-popup {
        position: fixed;
        z-index: 1100000;
        width: 280px;
        padding: 14px;
        border-radius: 14px;
    }
    .dp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
    }
    .dp-title { font-size: calc(13px*var(--text-scale)); font-weight: 800; color: var(--text-main); }
    .dp-nav {
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: var(--text-dim);
        cursor: pointer;
    }
    .dp-nav:hover { background: var(--bg-card); color: var(--accent); }

    .dp-weekdays {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 2px;
        margin-bottom: 6px;
    }
    .dp-weekday {
        text-align: center;
        font-size: calc(10px*var(--text-scale));
        font-weight: 800;
        color: var(--text-dim);
        text-transform: uppercase;
    }
    .dp-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 2px;
    }
    .dp-day {
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: var(--text-main);
        font-size: calc(12px*var(--text-scale));
        font-weight: 600;
        cursor: pointer;
        box-sizing: border-box;
    }
    .dp-day:hover { background: var(--accent-dim); color: var(--accent); }
    .dp-day.muted { color: var(--text-dim); opacity: 0.45; }
    .dp-day:disabled { opacity: 0.25; cursor: not-allowed; }
    .dp-day.today { border: 1px solid var(--accent); }
    .dp-day.selected {
        background: var(--accent);
        color: #fff;
        font-weight: 800;
    }
</style>

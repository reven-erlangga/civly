<script lang="ts">
    import { fade, fly } from "svelte/transition";
    import { onMount } from "svelte";
    import { CalendarDays, ChevronLeft, ChevronRight } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";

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

    const monthNames = [
        t("date.month1"), t("date.month2"), t("date.month3"), t("date.month4"),
        t("date.month5"), t("date.month6"), t("date.month7"), t("date.month8"),
        t("date.month9"), t("date.month10"), t("date.month11"), t("date.month12"),
    ];
    const dayNames = [
        t("date.day0"), t("date.day1"), t("date.day2"), t("date.day3"),
        t("date.day4"), t("date.day5"), t("date.day6"),
    ];

    let open = $state(false);
    let viewDate = $state<Date>(new Date());
    let containerEl: HTMLElement;
    let popupEl = $state<HTMLElement | null>(null);
    let popupPos = $state({ top: 0, left: 0 });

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
        if (open) {
            const rect = containerEl.getBoundingClientRect();
            const w = 280;
            let left = rect.left;
            if (left + w > window.innerWidth - 8) left = Math.max(8, window.innerWidth - w - 8);
            popupPos = { top: rect.bottom + 8, left };
        }
    });

    // Close when the page scrolls so the popup never floats detached
    function handleScroll() {
        if (open) open = false;
    }

    $effect(() => {
        if (value) {
            const d = parseDate(value);
            if (d) viewDate = d;
        }
    });

    function parseDate(str: string): Date | null {
        const parts = str.split("-");
        if (parts.length !== 3) return null;
        const y = Number(parts[0]), m = Number(parts[1]), day = Number(parts[2]);
        if (!y || !m || !day) return null;
        return new Date(y, m - 1, day);
    }

    function formatDate(d: Date): string {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
    }

    const viewTitle = $derived(
        `${monthNames[viewDate.getMonth()]} ${viewDate.getFullYear()}`
    );

    const daysInMonth = $derived(
        new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate()
    );
    // Monday-first offset
    const firstWeekday = $derived(
        (new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay() + 6) % 7
    );
    const daysInPrevMonth = $derived(
        new Date(viewDate.getFullYear(), viewDate.getMonth(), 0).getDate()
    );

    const cells = $derived.by(() => {
        const list: { date: Date; inMonth: boolean; disabled: boolean }[] = [];
        for (let i = firstWeekday - 1; i >= 0; i--) {
            list.push({
                date: new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, daysInPrevMonth - i),
                inMonth: false,
                disabled: false,
            });
        }
        for (let d = 1; d <= daysInMonth; d++) {
            list.push({
                date: new Date(viewDate.getFullYear(), viewDate.getMonth(), d),
                inMonth: true,
                disabled: false,
            });
        }
        const remaining = 42 - list.length;
        for (let d = 1; d <= remaining; d++) {
            list.push({
                date: new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, d),
                inMonth: false,
                disabled: false,
            });
        }
        return list.map((c) => {
            const f = formatDate(c.date);
            const belowMin = min ? f < min : false;
            const aboveMax = max ? f > max : false;
            return {
                ...c,
                disabled: belowMin || aboveMax,
            };
        });
    });

    const todayStr = $derived(formatDate(new Date()));

    function isSelected(d: Date) {
        return value === formatDate(d);
    }

    function isToday(d: Date) {
        return formatDate(d) === todayStr;
    }

    function selectDate(d: Date) {
        if ((min && formatDate(d) < min) || (max && formatDate(d) > max)) return;
        value = formatDate(d);
        onchange(value);
        open = false;
    }

    function prevMonth() {
        viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
    }
    function nextMonth() {
        viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
    }

    function handleDocumentClick(e: MouseEvent) {
        if (containerEl && !containerEl.contains(e.target as Node)) {
            if (popupEl && popupEl.contains(e.target as Node)) return;
            open = false;
        }
    }    function handleKeydown(e: KeyboardEvent) {
        if (e.key === "Escape") open = false;
    }

    onMount(() => {
        document.addEventListener("click", handleDocumentClick);
        document.addEventListener("keydown", handleKeydown);
        window.addEventListener("scroll", handleScroll, true);
        return () => {
            document.removeEventListener("click", handleDocumentClick);
            document.removeEventListener("keydown", handleKeydown);
            window.removeEventListener("scroll", handleScroll, true);
        };
    });
    const inputId = `dp-${Math.random().toString(36).slice(2, 8)}`;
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
        onclick={() => (open = !open)}
        aria-haspopup="dialog"
        aria-expanded={open}
    >
        <span class="dp-trigger-icon"><CalendarDays size={16} /></span>
        <span class="dp-trigger-text">{value || placeholder || t("date.selectDate")}</span>
    </button>

    {#if open}
        <div
            bind:this={popupEl}
            use:portal
            class="dp-popup floating-glass"
            style="top: {popupPos.top}px; left: {popupPos.left}px;"
            transition:fly={{ y: 6, duration: 150, opacity: 0 }}
            role="dialog"
            aria-label={t("date.calendar")}
        >
            <div class="dp-header">
                <button type="button" class="dp-nav" onclick={prevMonth} aria-label={t("date.prevMonth")}><ChevronLeft size={16} /></button>
                <span class="dp-title">{viewTitle}</span>
                <button type="button" class="dp-nav" onclick={nextMonth} aria-label={t("date.nextMonth")}><ChevronRight size={16} /></button>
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
                        class:selected={isSelected(cell.date)}
                        class:today={isToday(cell.date)}
                        class:muted={!cell.inMonth}
                        disabled={cell.disabled}
                        onclick={() => selectDate(cell.date)}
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
        z-index: 1100000; /* above modals (1000000 + layer) */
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

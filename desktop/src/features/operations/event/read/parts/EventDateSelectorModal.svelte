<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import SegmentedSelector from "$lib/components/atoms/SegmentedSelector.svelte";

    let {
        open = false,
        currentMonth = 0,
        currentYear = 2026,
        onClose = () => {},
        onSelect = (_month: number, _year: number) => {}
    } = $props<{
        open?: boolean;
        currentMonth?: number;
        currentYear?: number;
        onClose?: () => void;
        onSelect?: (month: number, year: number) => void;
    }>();

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const selectorOptions = [
        { label: "Month", value: "month" },
        { label: "Year", value: "year" }
    ];

    let selectorView = $state("month");
    const yearOptions = $derived(Array.from({ length: 12 }, (_, index) => currentYear - 5 + index));

    function selectMonth(month: number) {
        onSelect(month, currentYear);
        onClose();
    }

    function selectYear(year: number) {
        onSelect(currentMonth, year);
        selectorView = "month";
    }
</script>

<Modal open={open} title="Pick Date" onClose={onClose} maxWidth="360px" panelPadding="24px" overlayBlur="8px">
    {#snippet children()}
        <div class="selector-shell">
            <SegmentedSelector bind:value={selectorView} options={selectorOptions} />

            <div class="grid-shell">
                {#if selectorView === "month"}
                    <div class="grid">
                        {#each monthNames as month, index}
                            <button
                                class="grid-item"
                                class:is-active={index === currentMonth}
                                type="button"
                                onclick={() => selectMonth(index)}
                            >
                                {month}
                            </button>
                        {/each}
                    </div>
                {:else}
                    <div class="grid">
                        {#each yearOptions as year}
                            <button
                                class="grid-item"
                                class:is-active={year === currentYear}
                                type="button"
                                onclick={() => selectYear(year)}
                            >
                                {year}
                            </button>
                        {/each}
                    </div>
                {/if}
            </div>

            <p class="selection-note">
                Viewing {monthNames[currentMonth]} {currentYear}
            </p>
        </div>
    {/snippet}
</Modal>

<style>
    .selector-shell {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .grid-shell {
        display: flex;
    }

    .grid {
        width: 100%;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
    }

    .grid-item {
        height: 48px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 12px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        color: var(--text-main);
        font-size: calc(13px*var(--text-scale));
        font-weight: 700;
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .grid-item:hover {
        border-color: var(--accent);
        background: var(--accent-dim);
        color: var(--accent);
    }

    .grid-item.is-active {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
        box-shadow: var(--shadow-accent-md);
    }

    .selection-note {
        margin: 0;
        font-size: calc(12px*var(--text-scale));
        font-weight: 700;
        color: var(--text-dim);
        text-align: center;
    }
</style>

<script lang="ts">
    import SegmentedSelector from "$lib/components/atoms/SegmentedSelector.svelte";
    import type { EventView } from "../../shared/types/event.type";

    let {
        value = $bindable<EventView>("month"),
        onChange = () => {}
    } = $props<{
        value?: EventView;
        onChange?: (value: EventView) => void;
    }>();

    const options: { label: string; value: EventView }[] = [
        { label: "Month", value: "month" },
        { label: "Week", value: "week" },
        { label: "Day", value: "day" }
    ];

    function handleChange(nextValue: string) {
        value = nextValue as EventView;
        onChange(value);
    }
</script>

<SegmentedSelector bind:value={value} {options} onChange={handleChange} />

<script lang="ts">
    import Card from "$lib/components/atoms/Card.svelte";
    import Timeline from "$lib/components/atoms/Timeline.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";

    export interface TimelineActivity {
        id: string;
        date: string;
        title: string;
        description: string;
        user: string;
        type: "info" | "success" | "warning" | "error";
    }

    let {
        activities = [] as TimelineActivity[],
        title = "Aktivitas Terbaru",
        emptyText = "{t('timeline.empty')}",
        height = "360px",
        onRefresh = () => {},
        class: className = "",
    }: {
        activities?: TimelineActivity[];
        title?: string;
        emptyText?: string;
        height?: string;
        onRefresh?: () => void;
        class?: string;
    } = $props();
</script>

<Card class="flex flex-col gap-4 min-h-0 h-[360px] {className}">
    <div class="flex items-center justify-between shrink-0">
        <h3 class="text-[calc(15px*var(--text-scale))] font-extrabold text-(--text-main) m-0">{title}</h3>
    </div>

    <div class="flex-1 min-h-0 overflow-y-auto pr-1 mt-2">
        <Timeline items={activities} {emptyText} />
    </div>
</Card>

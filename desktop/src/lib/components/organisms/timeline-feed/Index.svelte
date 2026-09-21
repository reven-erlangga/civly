<script lang="ts">
    import { Card, Timeline } from "$lib/components/atoms";
    import type { TimelineActivity } from "./timeline-feed.type";
    import { text } from "$lib/guidelines";
    import { t } from "$lib/utils/i18n";

    export type { TimelineActivity };

    let {
        activities = [] as TimelineActivity[],
        title = "Aktivitas Terbaru",
        emptyText = "",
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
        <h3 class="{text.cardHeading} m-0">{title}</h3>
    </div>

    <div class="flex-1 min-h-0 overflow-y-auto pr-1 mt-2">
        <Timeline items={activities} emptyText={emptyText || t('timeline.empty')} />
    </div>
</Card>

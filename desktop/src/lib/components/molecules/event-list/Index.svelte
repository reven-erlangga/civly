<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import { Button, Card, DynamicIcon, EmptyState } from "$lib/components/atoms";
    import type { CalendarEvent } from "./event-list.type";
    import { text } from "$lib/guidelines";

    export type { CalendarEvent };
    let { events = [] as CalendarEvent[], onAddFollowUp = () => {}, onContextMenu = (e: MouseEvent, event: CalendarEvent) => {}, title = t('events.titleLabel'), emptyText = t('timeline.empty'), addButtonLabel = t('eventList.addEvent') } = $props<{
        events?: CalendarEvent[];
        onAddFollowUp?: () => void;
        onContextMenu?: (e: MouseEvent, event: CalendarEvent) => void;
        title?: string;
        emptyText?: string;
        addButtonLabel?: string;
    }>();
    const monthsName = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
</script>

<Card class="h-[360px] flex flex-col">
    {#snippet header()}
        <h3 class="{text.cardHeading} m-0">{title} {#if events.length > 0}({events.length}){/if}</h3>
    {/snippet}
    <div class="flex-1 min-h-0 overflow-y-auto pr-1">
        {#if events.length > 0}
            <div class="flex flex-col gap-2">
                {#each events as ev (ev.id || `${ev.year}-${ev.month}-${ev.day}-${ev.title}`)}
                    <div class="flex items-center gap-3 p-3 rounded-[12px] bg-(--bg-card) cursor-default select-none transition-all hover:bg-black/5" oncontextmenu={(e) => onContextMenu(e, ev)} role="listitem">
                        <div class="flex flex-col items-center justify-center w-[44px] h-[44px] rounded-[10px] bg-(--accent)/10 shrink-0">
                            <span class="{text.badge} text-(--accent)">{monthsName[ev.month]}</span>
                            <span class="{text.cardHeading} text-(--accent) leading-none">{ev.day}</span>
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="{text.body} font-extrabold truncate">{ev.title}</div>
                            <div class="{text.label} normal-case tracking-normal truncate">
                                {#if ev.startTime}
                                    <span class="font-semibold text-(--text-main) mr-1">{ev.startTime}</span>&bull; 
                                {/if}
                                {ev.description || ev.location || ''}
                            </div>
                        </div>
                    </div>
                {/each}
            </div>
        {:else}
            <EmptyState
                icon="m-calendar"
                title={t('eventList.emptyTitle')}
                subtitle={t('eventList.emptySubtitle')}
                class="h-full justify-center"
            />
        {/if}
    </div>
    
    <Button variant="primary" size="lg" onclick={onAddFollowUp} class="w-full shrink-0">
        <DynamicIcon name="m-calendar" size={16} /> {addButtonLabel}
    </Button>
</Card>

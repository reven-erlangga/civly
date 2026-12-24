<script lang="ts">
    import { t, getLocaleTag } from "$lib/utils/i18n";
    import { Button, Card, DynamicIcon, EmptyState } from "$lib/components/atoms";
    import type { CalendarEvent } from "./event-list.type";
    import { text } from "$lib/guidelines";

    export type { CalendarEvent };
    let {
        events = [] as CalendarEvent[],
        onAddFollowUp = () => {},
        onEditEvent = (_event: CalendarEvent) => {},
        onDeleteEvent = (_event: CalendarEvent) => {},
        onContextMenu = (e: MouseEvent, event: CalendarEvent) => {},
        title = t('events.titleLabel'),
        addButtonLabel = t('eventList.addEvent')
    } = $props<{
        events?: CalendarEvent[];
        onAddFollowUp?: () => void;
        onEditEvent?: (event: CalendarEvent) => void;
        onDeleteEvent?: (event: CalendarEvent) => void;
        onContextMenu?: (e: MouseEvent, event: CalendarEvent) => void;
        title?: string;
        addButtonLabel?: string;
    }>();
    const monthsName = $derived.by(() =>
        Array.from({ length: 12 }, (_, i) =>
            new Intl.DateTimeFormat(getLocaleTag(), { month: "short" }).format(new Date(2024, i, 1)),
        ),
    );
</script>

<Card class="h-[360px] flex flex-col">
    {#snippet header()}
        <h3 class="{text.cardHeading} m-0">{title} {#if events.length > 0}({events.length}){/if}</h3>
    {/snippet}
    <div class="flex-1 min-h-0 overflow-y-auto pr-1">
        {#if events.length > 0}
            <div class="flex flex-col gap-2">
                {#each events as ev (ev.id || `${ev.year}-${ev.month}-${ev.day}-${ev.title}`)}
                    <div class="flex items-center gap-3 p-3 rounded-[12px] bg-(--bg-card) select-none transition-all hover:bg-black/5" oncontextmenu={(e) => onContextMenu(e, ev)} role="listitem">
                        <div class="flex flex-col items-center justify-center w-[44px] h-[44px] rounded-[10px] bg-(--accent)/10 shrink-0">
                            <span class="{text.badge} text-(--accent)">{monthsName[(typeof ev.month === 'number' && ev.month >= 1 && ev.month <= 12) ? ev.month - 1 : (Number(ev.month) || 0)] ?? "Jan"}</span>
                            <span class="{text.cardHeading} text-(--accent) leading-none">{ev.day}</span>
                        </div>
                        <div class="min-w-0 flex-1 cursor-pointer" onclick={() => onEditEvent(ev)} role="button" tabindex="0" onkeydown={(e) => { if (e.key === 'Enter') onEditEvent(ev); }}>
                            <div class="{text.body} font-extrabold truncate">{ev.title}</div>
                            <div class="{text.label} normal-case tracking-normal truncate">
                                {#if ev.startTime}
                                    <span class="font-semibold text-(--text-main) mr-1">{ev.startTime}</span>&bull; 
                                {/if}
                                {ev.description || ev.location || ''}
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button
                                type="button"
                                title={t('common.edit')}
                                onclick={() => onEditEvent(ev)}
                                class="p-2 rounded-lg text-(--text-dim) hover:text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors"
                            >
                                <DynamicIcon name="m-edit" size={14} />
                            </button>
                            <button
                                type="button"
                                title={t('common.delete')}
                                onclick={() => onDeleteEvent(ev)}
                                class="p-2 rounded-lg text-(--text-dim) hover:text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors"
                            >
                                <DynamicIcon name="trash" size={14} />
                            </button>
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

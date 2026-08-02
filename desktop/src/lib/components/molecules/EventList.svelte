<script lang="ts">
    import Card from "$lib/components/atoms/Card.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import EmptyState from "$lib/components/atoms/EmptyState.svelte";
    import { t } from "$lib/utils/i18n";

    interface CalendarEvent { id?: string; title: string; day: number; month: number; year: number; description?: string; location?: string; startTime?: string; }
    let { events = [] as CalendarEvent[], onAddFollowUp = () => {}, onContextMenu = (e: MouseEvent, event: CalendarEvent) => {}, title = "Event Kalender", emptyText = "Belum ada event.", addButtonLabel = "Add Event" } = $props<{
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
    <h3 class="text-[15px] font-extrabold text-(--text-main) m-0 shrink-0">{title} {#if events.length > 0}({events.length}){/if}</h3>
    <div class="flex-1 min-h-0 overflow-y-auto my-3 pr-1">
        {#if events.length > 0}
            <div class="flex flex-col gap-2">
                {#each events as ev (ev.id || `${ev.year}-${ev.month}-${ev.day}-${ev.title}`)}
                    <div class="flex items-center gap-3 p-3 rounded-[12px] bg-(--bg-card) cursor-default select-none transition-all hover:bg-black/5" oncontextmenu={(e) => onContextMenu(e, ev)} role="listitem">
                        <div class="flex flex-col items-center justify-center w-[44px] h-[44px] rounded-[10px] bg-(--accent)/10 shrink-0">
                            <span class="text-[10px] font-extrabold text-(--accent) uppercase">{monthsName[ev.month]}</span>
                            <span class="text-[15px] font-black text-(--accent) leading-none">{ev.day}</span>
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="text-[13px] font-extrabold text-(--text-main) truncate">{ev.title}</div>
                            <div class="text-[11px] text-(--text-dim) truncate">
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

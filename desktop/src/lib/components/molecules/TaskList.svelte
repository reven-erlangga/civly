<script lang="ts">
    import Card from "$lib/components/atoms/Card.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import EmptyState from "$lib/components/atoms/EmptyState.svelte";
    import { Check } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";

    interface TaskItem { id: string; name: string; completed: boolean; }
    let { tasks = [] as TaskItem[], onToggle = (_id: string) => {}, onAddTask = () => {}, onContextMenu = (_e: MouseEvent, _task: TaskItem) => {}, title = "Tasks" } = $props<{
        tasks?: TaskItem[];
        onToggle?: (id: string) => void;
        onAddTask?: () => void;
        onContextMenu?: (e: MouseEvent, task: TaskItem) => void;
        title?: string;
    }>();
    const completed = $derived(tasks.filter((t: TaskItem) => t.completed).length);
    const progress = $derived(tasks.length ? Math.round((completed / tasks.length) * 100) : 0);
    const circumference = 2 * Math.PI * 16;
    const dashOffset = $derived(circumference * (1 - progress / 100));
</script>

<Card class="h-[360px] flex flex-col">
    <div class="flex items-center justify-between shrink-0">
        <h3 class="text-[15px] font-extrabold text-(--text-main) m-0">{title} ({completed}/{tasks.length})</h3>
        <div class="flex items-center gap-2">
            <!-- Circular Progress -->
            <div class="relative w-[40px] h-[40px] shrink-0">
                <svg class="w-full h-full -rotate-90" viewBox="0 0 40 40">
                    <circle cx="20" cy="20" r="16" fill="none" stroke="var(--glass-border)" stroke-width="3" />
                    <circle cx="20" cy="20" r="16" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"
                        stroke-dasharray={circumference} stroke-dashoffset={dashOffset} style="transition: stroke-dashoffset 0.5s ease" />
                </svg>
                <span class="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold text-(--text-dim)">{progress}%</span>
            </div>
            <!-- Add Task Button -->
            <Button variant="ghost" size="sm" onclick={onAddTask} title={t('taskList.addTask')}>
                <DynamicIcon name="m-edit" size={14} />
            </Button>
        </div>
    </div>
    <div class="flex-1 min-h-0 overflow-y-auto mt-3 pr-1">
        {#if tasks.length > 0}
            <div class="flex flex-col gap-1.5">
                {#each tasks as task (task.id)}
                    <button 
                        onclick={() => onToggle(task.id)} 
                        oncontextmenu={(e) => { e.preventDefault(); onContextMenu(e, task); }}
                        class="flex items-center gap-3 p-3 rounded-[12px] bg-(--bg-card) text-left cursor-pointer hover:bg-(--accent-dim) transition-colors border-none w-full"
                    >
                        <div class="w-[18px] h-[18px] rounded-[5px] border-2 flex items-center justify-center shrink-0 transition-colors" class:bg-(--accent)!={task.completed} class:border-(--accent)!={task.completed} class:border-(--glass-border)!={!task.completed}>
                            {#if task.completed}
                                <Check size={12} color="white" stroke-width={3} />
                            {/if}
                        </div>
                        <span class="text-[13px] font-bold text-(--text-main)" class:line-through={task.completed} class:opacity-50={task.completed}>{task.name}</span>
                        {#if task.completed}<span class="ml-auto text-[10px] font-extrabold text-[#34c759] uppercase">Selesai</span>{/if}
                    </button>
                {/each}
            </div>
        {:else}
            <EmptyState
                icon="m-info"
                title={t('taskList.emptyTitle')}
                subtitle={t('taskList.emptySubtitle')}
                class="h-full justify-center"
            />
        {/if}
    </div>
</Card>

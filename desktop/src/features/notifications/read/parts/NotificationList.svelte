<script lang="ts">
    import { CheckCheck, Trash2, Bell } from "@lucide/svelte";
    import { notificationsState } from "../../shared/stores/notifications.store.svelte";
    import { t } from "$lib/utils/i18n";

    let { compact = false } = $props<{ compact?: boolean }>();

    function relativeTime(ts: number): string {
        const diff = Date.now() - ts;
        const min = Math.floor(diff / 60000);
        if (min < 1) return "now";
        if (min < 60) return `${min}m`;
        const hr = Math.floor(min / 60);
        if (hr < 24) return `${hr}h`;
        const d = Math.floor(hr / 24);
        return `${d}d`;
    }

    function typeLabel(type: string): string {
        switch (type) {
            case "task-reminder":
                return "Task Reminder";
            case "system":
                return "System";
            default:
                return "General";
        }
    }
</script>

<div class="flex flex-col gap-2">
    {#if notificationsState.items.length === 0}
        <div class="flex flex-col items-center justify-center gap-3 text-(--text-dim) text-center p-8">
            <Bell size="42" strokeWidth="1" opacity="0.25" />
            <p class="text-[calc(13px*var(--text-scale))] leading-[1.5] m-0">{t('notifications.empty')}</p>
        </div>
    {:else}
        <div class="flex items-center justify-between pb-2 border-b border-(--glass-border) shrink-0 w-full px-1">
            <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase tracking-wider">
                {notificationsState.unreadCount > 0
                    ? `${notificationsState.unreadCount} unread`
                    : t('rightPanel.queue')}
            </span>
            <div class="flex gap-1.5">
                {#if notificationsState.unreadCount > 0}
                    <button
                        onclick={() => notificationsState.markAllRead()}
                        class="flex items-center gap-1 px-2 py-1 rounded-md text-[calc(10.5px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--accent) cursor-pointer transition-colors"
                    >
                        <CheckCheck size="12" /> Mark all read
                    </button>
                {/if}
                <button
                    onclick={() => notificationsState.clearAll()}
                    title="Clear all"
                    class="flex items-center gap-1 px-2 py-1 rounded-md text-[calc(10.5px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--color-danger) cursor-pointer transition-colors"
                >
                    <Trash2 size="12" /> Clear
                </button>
            </div>
        </div>
        <div class="flex flex-col gap-1.5">
            {#each notificationsState.items as item (item.id)}
                <button
                    onclick={() => notificationsState.markRead(item.id)}
                    class="flex items-start gap-3 p-3 rounded-[10px] border text-left cursor-pointer transition-colors w-full"
                    class:bg-(--bg-card)!={!item.read}
                    class:border-(--glass-border)!={!item.read}
                    class:bg-transparent={item.read}
                    class:opacity-60={item.read}
                >
                    <span
                        class="w-2 h-2 min-w-[8px] rounded-full mt-1.5"
                        class:bg-(--accent)!={!item.read}
                        class:bg-(--glass-border)={item.read}
                    ></span>
                    <div class="flex flex-col gap-0.5 min-w-0 flex-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-main) truncate">{item.title}</span>
                            <span class="text-[calc(9.5px*var(--text-scale))] font-bold text-(--text-dim) shrink-0">{relativeTime(item.createdAt)}</span>
                        </div>
                        <span class="text-[calc(10.5px*var(--text-scale))] text-(--text-dim) leading-[1.4]">{item.body}</span>
                        <span class="text-[calc(9px*var(--text-scale))] font-extrabold uppercase tracking-wider text-(--text-muted)">{typeLabel(item.type)}</span>
                    </div>
                </button>
            {/each}
        </div>
    {/if}
</div>

<script lang="ts">
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import Badge from "$lib/components/atoms/Badge.svelte";
    import { t } from "$lib/utils/i18n";

    export interface NavigationItem {
        id: string;
        label: string;
        icon: string;
        badge?: string | number;
        active?: boolean;
        href?: string;
    }

    let {
        items = [] as NavigationItem[],
        user = { name: "User", role: "Administrator", avatar: "" },
        onSelect = (_item: NavigationItem) => {},
        class: className = "",
    }: {
        items?: NavigationItem[];
        user?: { name: string; role: string; avatar?: string };
        onSelect?: (item: NavigationItem) => void;
        class?: string;
    } = $props();
</script>

<aside class="flex flex-col w-[260px] h-full bg-(--bg-window) border-r border-(--glass-border) p-4 shrink-0 justify-between {className}">
    <div class="flex flex-col gap-6">
        <!-- Brand / App Logo -->
        <div class="flex items-center gap-3 px-2 py-1">
            <div class="w-[36px] h-[36px] rounded-[10px] bg-(--accent) flex items-center justify-center text-white font-black text-[18px]">
                C
            </div>
            <div class="flex flex-col">
                <span class="text-[16px] font-black text-(--text-main) leading-none tracking-tight">{t('sidebar.appTitle')}</span>
                <span class="text-[11px] font-bold text-(--text-dim) mt-0.5">{t('sidebar.appSubtitle')}</span>
            </div>
        </div>

        <!-- Navigation Menu Items -->
        <nav class="flex flex-col gap-1">
            {#each items as item (item.id)}
                <button
                    onclick={() => onSelect(item)}
                    class="flex items-center gap-3 px-3 py-2.5 rounded-[12px] text-[13px] font-bold transition-all cursor-pointer border-none text-left w-full {item.active ? 'bg-(--accent) text-white' : 'bg-transparent text-(--text-dim) hover:text-(--text-main) hover:bg-white/5'}"
                >
                    <DynamicIcon name={item.icon} size={18} />
                    <span class="flex-1 truncate">{item.label}</span>
                    {#if item.badge}
                        <Badge variant={item.active ? "info" : "default"}>{item.badge}</Badge>
                    {/if}
                </button>
            {/each}
        </nav>
    </div>

    <!-- User Profile Footer Card -->
    <div class="flex items-center gap-3 p-3 rounded-[14px] bg-(--bg-card) border border-(--glass-border)">
        <div class="w-[38px] h-[38px] rounded-full bg-(--accent)/15 flex items-center justify-center text-(--accent) font-black text-[14px] overflow-hidden shrink-0">
            {#if user.avatar}
                <img src={user.avatar} alt={user.name} class="w-full h-full object-cover" />
            {:else}
                {user.name.charAt(0)}
            {/if}
        </div>
        <div class="min-w-0 flex-1">
            <div class="text-[13px] font-extrabold text-(--text-main) truncate">{user.name}</div>
            <div class="text-[11px] font-bold text-(--text-dim) truncate">{user.role}</div>
        </div>
    </div>
</aside>

<script lang="ts">
    import { Search } from "@lucide/svelte";

let { searchFilter = $bindable(""), statusFilter = $bindable("All"), onSearch = (_v: string) => {}, onStatus = (_v: string) => {} } = $props<{
        searchFilter?: string;
        statusFilter?: string;
        onSearch?: (v: string) => void;
        onStatus?: (v: string) => void;
    }>();

    const statuses = ["All", "In Progress", "Planning", "Completed", "On Hold"];
</script>

<div class="flex items-center gap-3 w-full">
    <div class="relative flex-1">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-(--text-dim)" size={16} stroke-width={2.5} />
        <input
            type="text"
            placeholder="Cari proyek..."
            class="w-full pl-9 pr-3 py-[9px] rounded-[12px] bg-(--bg-card) border border-(--glass-border) text-(--text-main) text-[13px] font-bold outline-none transition focus:border-(--accent)"
            bind:value={searchFilter}
            oninput={() => onSearch(searchFilter)}
        />
    </div>
    <div class="flex bg-(--bg-card) p-[3px] rounded-[10px] border border-(--glass-border) overflow-x-auto">
        {#each statuses as s}
            <button
                class="px-3 py-[6px] rounded-[8px] text-[11px] font-bold whitespace-nowrap transition-all"
                class:bg-(--accent)!={statusFilter === s}
                class:text-white!={statusFilter === s}
                class:text-(--text-dim)!={statusFilter !== s}
                onclick={() => onStatus(s)}
            >{s}</button>
        {/each}
    </div>
</div>

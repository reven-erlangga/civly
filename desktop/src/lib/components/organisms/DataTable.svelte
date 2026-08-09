<script lang="ts">
    import Card from "$lib/components/atoms/Card.svelte";
    import Input from "$lib/components/atoms/Input.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import Badge from "$lib/components/atoms/Badge.svelte";

    export interface TableColumn<T = any> {
        key: string;
        label: string;
        align?: "left" | "center" | "right";
        width?: string;
        render?: (row: T) => any;
    }

    let {
        columns = [] as TableColumn[],
        data = [] as any[],
        title = "Data Table",
        searchQuery = $bindable(""),
        searchPlaceholder = "Cari data...",
        onRowClick = (_row: any) => {},
        class: className = "",
    }: {
        columns?: TableColumn[];
        data?: any[];
        title?: string;
        searchQuery?: string;
        searchPlaceholder?: string;
        onRowClick?: (row: any) => void;
        class?: string;
    } = $props();

    let filteredData = $derived(
        searchQuery.trim()
            ? data.filter((row) =>
                  Object.values(row).some((val) =>
                      String(val).toLowerCase().includes(searchQuery.toLowerCase())
                  )
              )
            : data
    );
</script>

<Card class="flex flex-col gap-4 {className}">
    <!-- Header Controls -->
    <div class="flex items-center justify-between gap-4 flex-wrap">
        <h3 class="text-[calc(15px*var(--text-scale))] font-extrabold text-(--text-main) m-0">{title} ({filteredData.length})</h3>
        <div class="w-[220px]">
            <Input bind:value={searchQuery} placeholder={searchPlaceholder} />
        </div>
    </div>

    <!-- Table Container -->
    <div class="w-full overflow-x-auto rounded-[12px] border border-(--glass-border)">
        <table class="w-full border-collapse text-left text-[calc(13px*var(--text-scale))]">
            <thead>
                <tr class="bg-(--bg-card) border-b border-(--glass-border) text-(--text-dim) font-extrabold text-[calc(11px*var(--text-scale))] uppercase tracking-wider">
                    {#each columns as col}
                        <th class="px-4 py-3" style="text-align: {col.align || 'left'}; width: {col.width || 'auto'}">
                            {col.label}
                        </th>
                    {/each}
                </tr>
            </thead>
            <tbody class="divide-y divide-(--glass-border)">
                {#each filteredData as row, rowIndex (row.id || rowIndex)}
                    <!-- svelte-ignore a11y_click_events_have_key_events -->
                    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
                    <tr
                        onclick={() => onRowClick(row)}
                        class="hover:bg-white/5 transition-colors cursor-pointer text-(--text-main) font-semibold"
                    >
                        {#each columns as col}
                            <td class="px-4 py-3" style="text-align: {col.align || 'left'}">
                                {#if col.render}
                                    {@html col.render(row)}
                                {:else}
                                    {row[col.key] ?? "-"}
                                {/if}
                            </td>
                        {/each}
                    </tr>
                {:else}
                    <tr>
                        <td colspan={columns.length} class="text-center py-8 text-(--text-dim) font-bold">
                            Tidak ada data yang ditemukan.
                        </td>
                    </tr>
                {/each}
            </tbody>
        </table>
    </div>
</Card>

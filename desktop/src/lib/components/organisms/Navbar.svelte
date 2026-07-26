<script lang="ts">
    import Toolbar from "$lib/components/molecules/Toolbar.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import Input from "$lib/components/atoms/Input.svelte";

    let {
        title = "",
        subtitle = "",
        icon = "",
        searchQuery = $bindable(""),
        searchPlaceholder = "Cari dokumen atau proyek...",
        showSearch = true,
        onSearch = () => {},
        onOpenNotifications = () => {},
        onOpenPreferences = () => {},
        class: className = "",
    }: {
        title?: string;
        subtitle?: string;
        icon?: string;
        searchQuery?: string;
        searchPlaceholder?: string;
        showSearch?: boolean;
        onSearch?: (query: string) => void;
        onOpenNotifications?: () => void;
        onOpenPreferences?: () => void;
        class?: string;
    } = $props();
</script>

<div class="w-full shrink-0 {className}">
    <Toolbar {title} {subtitle} {icon}>
        {#snippet right()}
            <div class="flex items-center gap-3 w-full justify-end">
                {#if showSearch}
                    <div class="w-[240px] sm:w-[300px]">
                        <Input
                            bind:value={searchQuery}
                            placeholder={searchPlaceholder}
                            onkeydown={(e) => e.key === 'Enter' && onSearch(searchQuery)}
                        />
                    </div>
                {/if}

                <div class="flex items-center gap-1.5 shrink-0">
                    <Button variant="secondary" size="sm" onclick={onOpenNotifications} title="Notifikasi">
                        <DynamicIcon name="m-ticket" size={15} />
                    </Button>
                    <Button variant="secondary" size="sm" onclick={onOpenPreferences} title="Pengaturan & Preferensi">
                        <DynamicIcon name="m-gear" size={15} />
                    </Button>
                </div>
            </div>
        {/snippet}
    </Toolbar>
</div>

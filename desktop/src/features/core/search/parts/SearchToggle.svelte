<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { Search } from "@lucide/svelte";

    let { class: className = "" } = $props<{ class?: string }>();
</script>

<button
    class="w-[38px] h-[38px] hidden max-lg:flex items-center justify-center text-[var(--text-muted)] rounded-xl transition-all duration-200 bg-transparent border border-transparent outline-none cursor-pointer hover:bg-[var(--bg-card)] hover:text-[var(--accent)] {className}"
    onclick={() => uiState.openSearch()}
    aria-label={t('search.searchAria')}
    title={t('search.searchAria')}
>
    <Search size="18" />
</button>

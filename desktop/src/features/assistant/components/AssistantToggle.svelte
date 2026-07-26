<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { Sparkles } from "@lucide/svelte";

    let { class: className = "" } = $props<{ class?: string }>();

    function getFocusProjectIdFromActiveTab(): string | null {
        const path = tabsState.activeTab.path;
        const basePath = path.split("?")[0];
        if (basePath !== "/projects") return null;
        const queryIndex = path.indexOf("?");
        if (queryIndex === -1) return null;
        const params = new URLSearchParams(path.substring(queryIndex));
        return params.get("id");
    }
</script>

<button
    class="w-[38px] h-[38px] flex items-center justify-center text-[var(--text-muted)] rounded-xl transition-all duration-200 bg-transparent border border-transparent outline-none cursor-pointer hover:bg-[var(--bg-card)] hover:text-[var(--accent)] {className}"
    class:bg-[var(--accent-dim)]={uiState.showAiAssistant}
    class:text-[var(--accent)]={uiState.showAiAssistant}
    onclick={() =>
        uiState.toggleAiAssistant({
            focusProjectId: getFocusProjectIdFromActiveTab()
        })}
    aria-label="AI Assistant"
    title="AI Assistant"
>
    <Sparkles size="18" />
</button>

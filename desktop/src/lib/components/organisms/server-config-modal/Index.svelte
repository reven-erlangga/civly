<script lang="ts">
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { fade, scale } from "svelte/transition";
    import { Server, ArrowRight } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import { panels, buttons, forms } from "$lib/guidelines";
    import { ServerConfigStore } from "./server-config.store.svelte";

    const store = new ServerConfigStore();
</script>

{#if uiState.showServerConfigGate}
    <div class={panels.gateBackdrop} in:fade out:fade>
        <div class="{panels.gateModal} w-[min(500px,92vw)]" in:scale={{ start: 0.96 }} out:scale={{ start: 0.98 }}>
            <div class="p-7 pb-5 border-b border-(--glass-border)">
                <div class="flex flex-col gap-2">
                    <div class="w-11 h-11 bg-(--accent-dim) rounded-xl flex items-center justify-center mb-2 text-(--accent)">
                        <Server size={22} />
                    </div>
                    <h3 class="m-0 text-[calc(18px*var(--text-scale))] font-[850] text-(--text-main) tracking-tight">{t('serverConfig.title')}</h3>
                    <p class="m-0 text-[calc(12.5px*var(--text-scale))] font-[650] text-(--text-dim) leading-normal">{t('serverConfig.urlTip')}</p>
                </div>
            </div>

            <div class="p-7 flex flex-col gap-4">
                <div class={forms.fieldGroup}>
                    <label for="server-url" class={forms.fieldLabelUppercase}>{t('serverConfig.urlLabel')}</label>
                    <div class="flex bg-(--bg-card) border border-(--glass-border) rounded-(--radius-md) px-4 py-3 transition-all focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_1px_var(--accent)]">
                        <input
                            type="text"
                            id="server-url"
                            placeholder={t('serverConfig.urlPlaceholder')}
                            bind:value={store.urlInput}
                            onkeydown={(e) => e.key === 'Enter' && store.handleSave()}
                            class="flex-1 bg-transparent border-none outline-none text-(--text-main) text-[calc(13.5px*var(--text-scale))] font-semibold"
                        />
                    </div>
                    <span class="text-[calc(11px*var(--text-scale))] text-(--text-dim) font-medium">{t('serverConfig.urlTip')}</span>
                </div>

                {#if store.errorText}
                    <div class={panels.errorBox} transition:fade>{store.errorText}</div>
                {/if}

                <div class="flex justify-end mt-2">
                    <div class="flex gap-3">
                        <button class={buttons.gateGhost} onclick={() => store.useOffline()}>
                            {t('serverConfig.useOffline')}
                        </button>
                        <button class={buttons.gatePrimary} onclick={() => store.handleSave()}>
                            {t('serverConfig.connect')}
                            <ArrowRight size={16} stroke-width={2.5} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
{/if}

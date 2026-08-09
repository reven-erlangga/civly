<script lang="ts">
    import { slide } from "svelte/transition";
    import Toolbar from "$lib/components/molecules/Toolbar.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
import { Download, Copy } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import type { ProjectFile } from "$lib/stores/projects.svelte";

    let {
        file,
        onBack,
    }: {
        file: ProjectFile;
        onBack?: () => void;
    } = $props();

    function copyText(text: string, label: string) {
        navigator.clipboard.writeText(text);
    }
</script>

<div class="flex-1 flex flex-col min-h-0 w-full h-full">
    <!-- Preview Header Toolbar -->
    <Toolbar title={file.name} subtitle={`${file.size || ''} • Diunggah ${file.uploadedAt || ''}`} icon="m-file-image">
        {#snippet right()}
            {#if onBack}
                <Button variant="secondary" size="sm" onclick={onBack}>
                    <DynamicIcon name="m-arrow-left" size={14} />
                    <span>{t('docViewer.backToProject')}</span>
                </Button>
            {/if}
        {/snippet}
    </Toolbar>

    <div class="flex-1 flex flex-col items-center justify-center p-6 overflow-y-auto w-full min-h-0">
        {#if file.content}
            <img src={file.content} alt={file.name} class="max-w-full max-h-[70vh] rounded-[12px]" />
        {:else}
            <img src="https://images.unsplash.com/photo-1586075010923-2dd4570fb338?q=80&w=1200&auto=format&fit=crop" alt="Dokumen Preview" class="max-w-full max-h-[70vh] rounded-[12px]" />
        {/if}
        {#if file.ocrText}
            <div class="w-full max-w-[800px] mt-4 glass-card p-4 rounded-[16px]" in:slide>
                <div class="flex items-center justify-between mb-2">
                    <div class="flex items-center gap-2"><Download size={16} /><span class="text-[calc(13px*var(--text-scale))] font-extrabold text-(--text-main)">{t('docViewer.aiExtraction')}</span></div>
                    <button onclick={() => copyText(file.ocrText!, "Teks ekstraksi")} class="flex items-center gap-1 px-2 py-1 rounded-[8px] text-[calc(11px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--accent) cursor-pointer hover:bg-(--accent)/10 transition-colors">
                        <Copy size={12} />
                        Salin Teks
                    </button>
                </div>
                <div class="text-[calc(12px*var(--text-scale))] text-(--text-muted) leading-relaxed max-h-[200px] overflow-y-auto">{file.ocrText}</div>
            </div>
        {/if}
    </div>
</div>

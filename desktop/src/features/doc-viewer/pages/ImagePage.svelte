<script lang="ts">
    import { slide } from "svelte/transition";
    import Toolbar from "$lib/components/molecules/Toolbar.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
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
                    <span>Kembali ke Detail Proyek</span>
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
                    <div class="flex items-center gap-2"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><span class="text-[13px] font-extrabold text-(--text-main)">Hasil Ekstraksi Teks AI</span></div>
                    <button onclick={() => copyText(file.ocrText!, "Teks ekstraksi")} class="flex items-center gap-1 px-2 py-1 rounded-[8px] text-[11px] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--accent) cursor-pointer hover:bg-(--accent)/10 transition-colors">
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                        Salin Teks
                    </button>
                </div>
                <div class="text-[12px] text-(--text-muted) leading-relaxed max-h-[200px] overflow-y-auto">{file.ocrText}</div>
            </div>
        {/if}
    </div>
</div>

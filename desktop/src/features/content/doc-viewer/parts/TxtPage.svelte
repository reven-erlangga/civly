<script lang="ts">
    import { Toolbar } from "$lib/components/molecules";
    import { Button, DynamicIcon } from "$lib/components/atoms";
    import { t } from "$lib/utils/i18n";
    import type { ProjectFile } from "$lib/stores/projects/projects.svelte";
    import { decodeTextContent } from "../shared/utils/doc-viewer.util";

    import { documentActionStore, shareDocumentWithFeedback } from "../stores/document-action.stores.svelte";

    let {
        file,
        onBack,
    }: {
        file: ProjectFile;
        onBack?: () => void;
    } = $props();

    // Local uploads may only carry a data: URL (`content`/`url`); decode it so
    // the viewer shows the real text instead of the raw base64 payload.
    const textContent = $derived(
        decodeTextContent(file.content || file.url || file.ocrText || "")
    );
</script>

<div class="flex-1 flex flex-col min-h-0 w-full h-full">
    <!-- Preview Header Toolbar -->
    <Toolbar title={file.name} subtitle={`${file.size || ''} • Diunggah ${file.uploadedAt || ''}`} icon="m-file-txt">
        {#snippet right()}
            <div class="flex items-center gap-1.5">
                <Button
                    variant="ghost"
                    size="sm"
                    onclick={() => documentActionStore.downloadFile(file)}
                    title={t('docViewer.downloadDocument')}
                >
                    <DynamicIcon name="m-download" size={14} />
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onclick={() => documentActionStore.printDocument(file)}
                    title={t('docViewer.printDocument')}
                >
                    <DynamicIcon name="m-print" size={14} />
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onclick={() => shareDocumentWithFeedback(file)}
                    title={t('docViewer.shareDocument')}
                >
                    <DynamicIcon name="m-share" size={14} />
                </Button>
            </div>

            {#if onBack}
                <div class="w-[1px] h-[18px] bg-(--glass-border) mx-1"></div>
                <Button variant="primary" size="sm" onclick={onBack}>
                    <DynamicIcon name="m-arrow-left" size={14} />
                    <span>{t('common.back')}</span>
                </Button>
            {/if}
        {/snippet}
    </Toolbar>

    <div class="flex-1 flex flex-col p-6 overflow-y-auto bg-(--bg-main) min-h-0 w-full">
        <div class="max-w-[800px] w-full mx-auto p-6 rounded-[16px] bg-(--bg-card) border border-(--glass-border) shadow-sm">
            <pre class="font-mono text-[calc(13px*var(--text-scale))] text-(--text-main) whitespace-pre-wrap leading-relaxed m-0 select-text">{textContent}</pre>
        </div>
    </div>
</div>

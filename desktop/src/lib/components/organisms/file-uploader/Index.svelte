<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import { Button, Card, DynamicIcon } from "$lib/components/atoms";
    import type { FileItem } from "./file-uploader.type";
    import { text } from "$lib/guidelines";
    import { FileUploaderStore } from "./file-uploader.store.svelte";

    export type { FileItem };

    let {
        files = [] as FileItem[],
        isUploading = false,
        uploadStatus = "",
        uploadProgress = 0,
        onUpload = (_files: File[]) => {},
        onOpenFile = (_file: FileItem) => {},
        onTogglePin = (_file: FileItem) => {},
        onShareFile = (_file: FileItem) => {},
        onPrintFile = (_file: FileItem) => {},
        onDeleteFile = (_file: FileItem) => {},
        title = "Dokumen & Berkas",
        class: className = "",
        accept = "",
        multiple = true,
    }: {
        files?: FileItem[];
        isUploading?: boolean;
        uploadStatus?: string;
        uploadProgress?: number;
        onUpload?: (files: File[]) => void;
        onOpenFile?: (file: FileItem) => void;
        onTogglePin?: (file: FileItem) => void;
        onShareFile?: (file: FileItem) => void;
        onPrintFile?: (file: FileItem) => void;
        onDeleteFile?: (file: FileItem) => void;
        title?: string;
        class?: string;
        accept?: string;
        multiple?: boolean;
    } = $props();

    const store = new FileUploaderStore();
    let fileInputEl = $state<HTMLInputElement | null>(null);

    $effect(() => {
        if (fileInputEl) store.bindFileInput(fileInputEl);
    });
</script>

<Card class="flex flex-col gap-4 {className}">
    <div class="flex items-center justify-between">
        <h3 class="{text.cardHeading} m-0">{title} ({files.length})</h3>
    </div>

    <input
        bind:this={fileInputEl}
        type="file"
        hidden
        {accept}
        {multiple}
        onchange={(e) => store.handleFileChange(e, onUpload)}
    />

    <!-- Upload Zone -->
    <div
        class="border-2 border-dashed border-(--glass-border) hover:border-(--accent) rounded-[14px] p-6 text-center transition-all cursor-pointer bg-(--bg-card)/50 hover:bg-(--accent)/5 flex flex-col items-center justify-center gap-2"
        role="button"
        tabindex="0"
        onclick={() => store.openPicker()}
        onkeydown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); store.openPicker(); } }}
    >
        <DynamicIcon name="m-cloud" size={28} />
        {#if isUploading}
            <span class="{text.body} font-bold text-(--accent)">{uploadStatus || `${t('common.loading')} ${uploadProgress}%`}</span>
        {:else}
            <span class="{text.body} font-bold text-(--text-main)">{t('fileUploader.dropzone')}</span>
            <span class="{text.label} font-bold">{t('fileUploader.supportedFormats')}</span>
        {/if}
    </div>

    <!-- File List Container -->
    <div class="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
        {#each files as file (file.id || file.name)}
            <div class="flex items-center gap-3 p-3 rounded-[12px] bg-(--bg-card) hover:bg-white/5 transition-colors border border-(--glass-border)">
                <span class="{text.badge} px-2 py-1 rounded-[6px] bg-(--accent)/10 text-(--accent)">{file.type}</span>
                <div class="min-w-0 flex-1">
                    <div class="{text.body} font-bold text-(--text-main) truncate">{file.name}</div>
                    {#if file.size || file.uploadedAt}
                        <div class="{text.label} normal-case tracking-normal">{file.size || ''} {file.uploadedAt ? `• ${file.uploadedAt}` : ''}</div>
                    {/if}
                </div>
                <div class="flex items-center gap-1">
                    {#if !file.url}
                        <Button variant="secondary" size="sm" onclick={() => onTogglePin(file)} title={file.isPinned ? t('fileUploader.unpin') || 'Unpin' : t('fileUploader.pin') || 'Pin'}>
                            <DynamicIcon name={file.isPinned ? "m-lock" : "m-unlock"} size={14} />
                        </Button>
                    {/if}
                    <Button variant="ghost" size="sm" onclick={() => onShareFile(file)} title={t('common.share')}>
                        <DynamicIcon name="m-share" size={14} />
                    </Button>
                    <Button variant="ghost" size="sm" onclick={() => onPrintFile(file)} title={t('common.print')}>
                        <DynamicIcon name="m-print" size={14} />
                    </Button>
                    <Button variant="primary" size="sm" onclick={() => onOpenFile(file)} title={t('fileUploader.openFile')}>
                        <DynamicIcon name="m-file-pdf" size={14} />
                    </Button>
                    <Button variant="ghost" size="sm" onclick={() => onDeleteFile(file)} title={t('common.delete')} class="text-(--color-danger) hover:bg-(--color-danger)/10">
                        <DynamicIcon name="m-trash" size={14} />
                    </Button>
                </div>
            </div>
        {:else}
            <div class="flex flex-col items-center justify-center gap-2 py-10 text-center">
                <div class="w-11 h-11 rounded-2xl bg-(--accent-dim) text-(--accent) flex items-center justify-center">
                    <DynamicIcon name="m-folder" size={22} />
                </div>
                <div class="{text.body} font-bold text-(--text-main)">{t('fileUploader.empty')}</div>
                <div class="{text.label} normal-case tracking-normal font-semibold max-w-[280px]">{t('fileUploader.emptyHint')}</div>
            </div>
        {/each}
    </div>
</Card>

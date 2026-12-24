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
        title = t('fileUploader.documentsAndFiles'),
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
    let isDragging = $state(false);

    $effect(() => {
        if (fileInputEl) store.bindFileInput(fileInputEl);
    });

    // ponytail: safety net so isDragging can never stick (Esc-cancelled drag,
    // drop outside the zone, window blur). File drops are preventDefaulted so
    // a missed drop can't navigate the webview away; text drops untouched.
    $effect(() => {
        const onWinDrop = (e: DragEvent) => {
            isDragging = false;
            if (Array.from(e.dataTransfer?.types ?? []).includes("Files")) {
                e.preventDefault();
            }
        };
        const onBlur = () => { isDragging = false; };
        window.addEventListener("drop", onWinDrop, true);
        window.addEventListener("blur", onBlur);
        return () => {
            window.removeEventListener("drop", onWinDrop, true);
            window.removeEventListener("blur", onBlur);
        };
    });

    // ponytail: native HTML5 drop, same File[] pipeline as the click picker.
    function handleDrop(e: DragEvent) {
        e.preventDefault();
        isDragging = false;
        const dropped = Array.from(e.dataTransfer?.files ?? []);
        if (dropped.length > 0) onUpload(dropped);
    }
</script>

<Card class="flex flex-col gap-4 {className}">
    <div class="flex items-center justify-between">
        <h3 class="{text.cardHeading} m-0">{title} ({files.length})</h3>
    </div>

    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <!-- Upload Zone: a <label> wrapping the input so clicking opens the file
         dialog natively (no JS click dispatch for WebViews to block).
         Keyboard still uses the picker via keydown below. -->
    <label
        class="border-2 border-dashed border-(--glass-border) hover:border-(--accent) rounded-[14px] p-6 text-center transition-all cursor-pointer bg-(--bg-card)/50 hover:bg-(--accent)/5 flex flex-col items-center justify-center gap-2 {isDragging ? 'border-(--accent) bg-(--accent)/10' : ''}"
        tabindex="0"
        onkeydown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); store.openPicker(); } }}
        ondragover={(e) => { e.preventDefault(); if (Array.from(e.dataTransfer?.types ?? []).includes("Files")) isDragging = true; }}
        ondragleave={(e) => { if (!(e.currentTarget as Node).contains(e.relatedTarget as Node | null)) isDragging = false; }}
        ondrop={handleDrop}
    >
    <!-- ponytail: rendered-but-invisible instead of `hidden` — WebKit (Tauri
         macOS) refuses programmatic .click() on display:none inputs, so the
         picker dialog would never open. -->
    <input
        bind:this={fileInputEl}
        type="file"
        class="absolute h-px w-px opacity-0 overflow-hidden"
        aria-hidden="true"
        tabindex="-1"
        {accept}
        {multiple}
        onchange={(e) => store.handleFileChange(e, onUpload)}
    />
        <!-- ponytail: pointer-events-none so the bouncing icon never steals
             hit-testing mid-drag (drop always lands on the zone itself). -->
        <span class="flex pointer-events-none {isDragging ? 'animate-bounce' : ''}">
            <DynamicIcon name="m-cloud" size={28} />
        </span>
        {#if isUploading}
            <span class="{text.body} font-bold text-(--accent)">{uploadStatus || `${t('common.loading')} ${uploadProgress}%`}</span>
        {:else}
            <span class="{text.body} font-bold text-(--text-main)">{t('fileUploader.dropzone')}</span>
            <span class="{text.label} font-bold">{t('fileUploader.supportedFormats')}</span>
        {/if}
    </label>

    {#if files.length > 0}
    <!-- File List Container -->
    <div class="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1 mt-3">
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
        {/each}
    </div>
    {/if}
</Card>

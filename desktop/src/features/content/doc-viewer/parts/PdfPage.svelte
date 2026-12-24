<script lang="ts">
    import CommentsSidebar from "./CommentsSidebar.svelte";
    import { Toolbar } from "$lib/components/molecules";
import { MessageSquare, Mic, Pause, Play, X } from "@lucide/svelte";
    import { Button, DynamicIcon } from "$lib/components/atoms";
    import { t } from "$lib/utils/i18n";
    import { audioListenerStore } from "../stores/audio-listener.stores.svelte";
    import { zoomControlStore } from "../stores/zoom-control.stores.svelte";
    import { manageCommentStore } from "../stores/manage-comment.stores.svelte";
    import { scrollControlStore } from "../stores/scroll-control.stores.svelte";
    import { documentActionStore, shareDocumentWithFeedback } from "../stores/document-action.stores.svelte";
    import { escapeHtml, renderHighlights, formatTimeDisplay } from "../shared/utils/doc-viewer.util";
    import type { ProjectFile } from "$lib/stores/projects/projects.svelte";
    import type {
        PdfPage as PdfPageType,
    } from "../types/doc-viewer.type";

    let {
        file,
        projectId = "",
        highlights = [] as any[],
        onBack,
    }: {
        file: ProjectFile;
        projectId?: string;
        highlights?: any[];
        onBack?: () => void;
    } = $props();

    let fileName = $derived(file.name);

    // Remote documents (ImageKit URL) and locally uploaded PDFs (data: URL) are
    // both rendered in an embedded viewer.
    function pdfSourceOf(f: ProjectFile): string | null {
        const url = f.url?.trim();
        if (url) return url;
        const content = f.content?.trim();
        if (content && content.startsWith("data:application/pdf")) return content;
        return null;
    }

    let pdfSrc = $state<string | null>(null);

    /** Decode a data: URL into a Blob without fetch (fetch is blocked by CSP). */
    function dataUrlToBlob(dataUrl: string): Blob | null {
        const match = /^data:([^;,]*)(;base64)?,([\s\S]*)$/.exec(dataUrl);
        if (!match) return null;
        const mime = match[1] || "application/pdf";
        const payload = match[3];
        if (!match[2]) {
            try {
                return new Blob([decodeURIComponent(payload)], { type: mime });
            } catch {
                return null;
            }
        }
        try {
            const binary = atob(payload);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i += 1) {
                bytes[i] = binary.charCodeAt(i);
            }
            return new Blob([bytes], { type: mime });
        } catch {
            return null;
        }
    }

    // A data: URL inside an iframe is unreliable in WebView2 (and CSP blocks
    // fetch on data:), so decode it to a blob URL locally.
    $effect(() => {
        const raw = pdfSourceOf(file);
        if (!raw) {
            pdfSrc = null;
            return;
        }
        if (!raw.startsWith("data:")) {
            pdfSrc = raw;
            return;
        }

        const blob = dataUrlToBlob(raw);
        if (!blob) {
            pdfSrc = null;
            return;
        }
        const objectUrl = URL.createObjectURL(blob);
        pdfSrc = objectUrl;

        return () => {
            URL.revokeObjectURL(objectUrl);
        };
    });

    const isRemotePdf = $derived(pdfSrc !== null);

    // Must follow the `file` prop: the workspace reuses this component instance
    // when switching preview tabs, so the previous one-shot init kept showing
    // the first document even after another file was opened.
    const pdfPagesData: PdfPageType[] = $derived([
        {
            pageNumber: 1,
            blocks: [
                { id: `p1-b1`, type: "h2", text: `DOKUMEN LAMPIRAN: ${file.name}` },
                { id: `p1-b2`, type: "subtitle", text: `Status Berkas: Aktif • Ukuran: ${file.size || "1.2 MB"} • Diunggah: ${file.uploadedAt || new Date().toISOString().split("T")[0]}` },
                { id: `p1-b3`, type: "h4", text: "1. Ringkasan & Spesifikasi Dokumen" },
                { id: `p1-b4`, type: "p", text: file.ocrText || (file.content && !file.content.startsWith("data:") ? file.content : `Dokumen ini merupakan lampiran resmi yang telah diunggah dan diverifikasi dalam sistem manajemen Civly. Seluruh hak cipta dan kepemilikan dokumen ini dilindungi sesuai dengan ketentuan yang berlaku.`) },
                { id: `p1-b5`, type: "h4", text: "2. Catatan & Verifikasi Internal" },
                { id: `p1-b6`, type: "p", text: `Berkas ${file.name} ini telah melewati pemeriksaan keabsahan metadata digital dan siap digunakan untuk keperluan administrasi maupun peninjauan pengadaan.` }
            ]
        }
    ]);

    function handleContainerScroll(e: Event) {
        zoomControlStore.handlePdfScroll(e, pdfPagesData.length);
        scrollControlStore.onContainerScroll(e);
    }
</script>

<div class="flex flex-1 w-full h-full min-h-0 overflow-hidden">
    <div class="flex-1 flex flex-col min-h-0 overflow-hidden">
        <!-- Preview Header Toolbar -->
        <Toolbar
            title={file.name}
            subtitle={`${file.size || ""} • Diunggah ${file.uploadedAt || ""}`}
            icon="m-file-pdf"
        >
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
                    <div
                        class="w-[1px] h-[18px] bg-(--glass-border) mx-1"
                    ></div>
                    <Button variant="primary" size="sm" onclick={onBack}>
                        <DynamicIcon name="m-arrow-left" size={14} />
                        <span>{t('common.back')}</span>
                    </Button>
                {/if}
            {/snippet}
        </Toolbar>

        <!-- PDF Toolbar -->
        {#if !isRemotePdf}
        <div
            class="flex items-center gap-3 px-4 py-2 border-b border-(--glass-border) shrink-0 bg-(--bg-main)"
        >
            <span class="text-[calc(12px*var(--text-scale))] font-bold text-(--text-dim)"
                >Halaman {zoomControlStore.currentPdfPage} dari {pdfPagesData.length}</span
            >
            <div class="flex items-center gap-1.5 ml-auto">
                <Button
                    onclick={zoomControlStore.zoomOut}
                    disabled={zoomControlStore.pdfZoomLevel <= 50}
                    variant="secondary"
                    size="sm"
                    title="Zoom Out"
                >
                    <DynamicIcon name="m-zoom-out" size={14} />
                </Button>
                <span
                    class="text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-main) min-w-[40px] text-center"
                    >{zoomControlStore.pdfZoomLevel}%</span
                >
                <Button
                    onclick={zoomControlStore.zoomIn}
                    disabled={zoomControlStore.pdfZoomLevel >= 200}
                    variant="secondary"
                    size="sm"
                    title="Zoom In"
                >
                    <DynamicIcon name="m-zoom-in" size={14} />
                </Button>
            </div>
        </div>
        {/if}

        <!-- PDF Content -->
        {#if isRemotePdf}
        <div class="flex-1 min-h-0">
            <iframe
                src={pdfSrc ?? ""}
                title={file.name}
                class="w-full h-full border-none bg-white"
            ></iframe>
        </div>
        {:else}
        <div
            class="flex-1 overflow-y-auto p-6 relative"
            bind:this={scrollControlStore.pdfContentEl}
            onscroll={handleContainerScroll}
            onmouseup={() =>
                manageCommentStore.handleSelectionChange(
                    pdfPagesData,
                    scrollControlStore.pdfContentEl,
                )}
            oncontextmenu={(e) =>
                manageCommentStore.handleContextMenu(
                    e,
                    pdfPagesData,
                    scrollControlStore.pdfContentEl,
                )}
            role="presentation"
        >
            <!-- Selection Toolbar -->
            {#if manageCommentStore.selectionToolbarVisible && manageCommentStore.currentSelectionRange}
                <div
                    class="absolute z-50 flex items-center gap-1 p-1 rounded-[10px] bg-(--text-main) shadow-lg"
                    style="left:{manageCommentStore.selectionToolbarX}px;top:{manageCommentStore.selectionToolbarY}px;transform:translate(-50%, -100%);"
                    onmousedown={(e) => e.stopPropagation()}
                    onmouseup={(e) => e.stopPropagation()}
                    role="presentation"
                >
                    {#if !manageCommentStore.showCommentEditor}
                        <button
                            class="w-[24px] h-[24px] rounded-[6px] border-none cursor-pointer bg-[#fbc02d] hover:opacity-80"
                            onclick={() =>
                                manageCommentStore.applyHighlight(
                                    "yellow",
                                    projectId,
                                    fileName,
                                )}
                            title="Highlight Kuning"
                        ></button>
                        <button
                            class="w-[24px] h-[24px] rounded-[6px] border-none cursor-pointer bg-[#388e3c] hover:opacity-80"
                            onclick={() =>
                                manageCommentStore.applyHighlight(
                                    "green",
                                    projectId,
                                    fileName,
                                )}
                            title="Highlight Hijau"
                        ></button>
                        <button
                            class="w-[24px] h-[24px] rounded-[6px] border-none cursor-pointer bg-[#1976d2] hover:opacity-80"
                            onclick={() =>
                                manageCommentStore.applyHighlight(
                                    "blue",
                                    projectId,
                                    fileName,
                                )}
                            title="Highlight Biru"
                        ></button>
                        <button
                            class="w-[24px] h-[24px] rounded-[6px] border-none cursor-pointer bg-[#d81b60] hover:opacity-80"
                            onclick={() =>
                                manageCommentStore.applyHighlight(
                                    "pink",
                                    projectId,
                                    fileName,
                                )}
                            title="Highlight Pink"
                        ></button>
                        <div class="w-[1px] h-[18px] bg-white/20 mx-1"></div>
                        <button
                            onclick={manageCommentStore.openCommentInput}
                            class="flex items-center gap-1 px-2 py-1 rounded-[6px] border-none bg-transparent text-white text-[calc(11px*var(--text-scale))] font-bold cursor-pointer hover:bg-white/10"
                        >
                            <MessageSquare size={12} stroke-width={2.5} />
                            Komentar
                        </button>
                    {:else}
                        <div class="flex items-center gap-2 p-2">
                            <input
                                type="text"
                                placeholder="Tulis komentar..."
                                bind:value={manageCommentStore.commentInputText}
                                onkeydown={(e) =>
                                    e.key === "Enter" &&
                                    manageCommentStore.saveComment(
                                        projectId,
                                        fileName,
                                    )}
                                class="bg-white/10 border border-white/20 rounded-[6px] px-2 py-1 text-white text-[calc(12px*var(--text-scale))] font-bold outline-none w-[160px]"
                            />
                            {#if !audioListenerStore.recordedAudioUrl && !audioListenerStore.isRecording}
                                <button
                                    onclick={() =>
                                        audioListenerStore.startRecording()}
                                    class="p-1 rounded-[6px] border-none bg-transparent text-[#ef4444] cursor-pointer hover:bg-white/10"
                                    title="Rekam Suara"
                                >
                                    <Mic size={14} stroke-width={2.5} />
                                </button>
                            {:else if audioListenerStore.isRecording}
                                <div class="flex items-center gap-2">
                                    <span
                                        class="w-[8px] h-[8px] rounded-full bg-[#ef4444] animate-pulse"
                                    ></span>
                                    <span
                                        class="text-white text-[calc(11px*var(--text-scale))] font-bold"
                                        >{formatTimeDisplay(
                                            audioListenerStore.recordDuration,
                                        )}</span
                                    >
                                    <button
                                        onclick={audioListenerStore.stopRecording}
                                        class="px-2 py-0.5 rounded-[4px] border-none bg-[#ef4444] text-white text-[calc(10px*var(--text-scale))] font-bold cursor-pointer"
                                        >Stop</button
                                    >
                                </div>
                            {:else}
                                <div class="flex items-center gap-1">
                                    <button
                                        onclick={audioListenerStore.togglePlayDraft}
                                        aria-label="Putar draf audio"
                                        title="Putar"
                                        class="p-1 rounded-[4px] border-none bg-white/10 text-white cursor-pointer hover:bg-white/20"
                                    >
                                        {#if audioListenerStore.isPlayingDraft}
                                            <Pause size={10} fill="currentColor" />
                                        {:else}
                                            <Play size={10} fill="currentColor" />
                                        {/if}
                                    </button>
                                    <span class="text-white text-[calc(10px*var(--text-scale))]"
                                        >{formatTimeDisplay(
                                            audioListenerStore.recordedAudioDuration,
                                        )}</span
                                    >
                                    <button
                                        onclick={audioListenerStore.clearDraft}
                                        aria-label={t('docViewer.deleteRecordingDraft')}
                                        title={t('common.delete')}
                                        class="p-1 rounded-[4px] border-none bg-transparent text-white/60 cursor-pointer hover:text-white"
                                    >
                                        <X size={10} stroke-width={2.5} />
                                    </button>
                                </div>
                            {/if}
                            <div class="flex gap-1">
                                <select
                                    bind:value={
                                        manageCommentStore.draftHighlightColor
                                    }
                                    class="bg-white/10 border border-white/20 rounded-[4px] text-white text-[calc(10px*var(--text-scale))] p-0.5 outline-none"
                                >
                                    <option value="yellow">{t('docViewer.highlightYellow')}</option>
                                    <option value="green">{t('docViewer.highlightGreen')}</option>
                                    <option value="blue">{t('docViewer.highlightBlue')}</option>
                                    <option value="pink">{t('docViewer.highlightPink')}</option>
                                </select>
                                <button
                                    onclick={() =>
                                        manageCommentStore.saveComment(
                                            projectId,
                                            fileName,
                                        )}
                                    class="px-2 py-0.5 rounded-[4px] border-none bg-(--accent) text-white text-[calc(10px*var(--text-scale))] font-bold cursor-pointer"
                                    >{t('common.save')}</button
                                >
                                <button
                                    onclick={() => {
                                        manageCommentStore.clearSelection();
                                        audioListenerStore.stopRecording();
                                    }}
                                    class="px-2 py-0.5 rounded-[4px] border border-white/20 bg-transparent text-white text-[calc(10px*var(--text-scale))] font-bold cursor-pointer"
                                    >{t('common.cancel')}</button
                                >
                            </div>
                        </div>
                    {/if}
                </div>
            {/if}

            <!-- PDF Pages -->
            <div
                class="flex flex-col items-center gap-[30px] w-full"
                style="zoom:{zoomControlStore.pdfZoomLevel}%"
            >
                {#if pdfPagesData.length === 0}
                    <div class="flex items-center justify-center w-full min-h-[400px] text-(--text-dim)">
                        <p class="text-[calc(14px*var(--text-scale))] font-semibold">{t('docViewer.pdfNotLoaded')}</p>
                    </div>
                {:else}
                    {#each pdfPagesData as page}
                    <div
                        class="bg-white p-8 w-[794px] min-h-[1123px] mx-auto shadow-(--shadow-elevation-xs) flex flex-col"
                    >
                        <div
                            class="text-[calc(10px*var(--text-scale))] font-bold text-gray-300 mb-2 text-right"
                        >
                            CIVLY SYSTEM
                        </div>
                        {#each page.blocks as block}
                            {#if block.type === "h2"}
                                <h2
                                    data-block-id={block.id}
                                    class="text-[calc(16px*var(--text-scale))] font-black text-gray-900 mb-3"
                                >
                                    {@html renderHighlights(block, highlights)}
                                </h2>
                            {:else if block.type === "h4"}
                                <h4
                                    data-block-id={block.id}
                                    class="text-[calc(13px*var(--text-scale))] font-extrabold text-gray-800 mt-3 mb-1.5"
                                >
                                    {@html renderHighlights(block, highlights)}
                                </h4>
                            {:else if block.type === "subtitle"}
                                <p
                                    data-block-id={block.id}
                                    class="text-[calc(12px*var(--text-scale))] font-bold text-gray-500 mb-3"
                                >
                                    {@html renderHighlights(block, highlights)}
                                </p>
                            {:else}
                                <p
                                    data-block-id={block.id}
                                    class="text-[calc(12px*var(--text-scale))] font-medium text-gray-700 leading-relaxed mb-1"
                                >
                                    {@html renderHighlights(block, highlights)}
                                </p>
                            {/if}
                        {/each}
                        <div
                            class="mt-auto pt-3 border-t border-gray-200 text-[calc(10px*var(--text-scale))] text-gray-400 font-bold"
                        >
                            Halaman {page.pageNumber} dari {pdfPagesData.length}
                        </div>
                    </div>
                {/each}
                {/if}
            </div>
        </div>
        {/if}
    </div>

    <CommentsSidebar
        {highlights}
        onScrollTo={manageCommentStore.scrollToHighlight}
        onRemove={manageCommentStore.removeHighlight}
        playingAudioId={audioListenerStore.playingAudioId}
        playingAudioCurrentTime={audioListenerStore.playingAudioCurrentTime}
        playingAudioDuration={audioListenerStore.playingAudioDuration}
        playingAudioPaused={audioListenerStore.playingAudioPaused}
        onTogglePlay={audioListenerStore.togglePlayComment}
        onWaveformClick={audioListenerStore.handleWaveformClick}
        onEdit={manageCommentStore.startEditComment}
        onUpdateComment={manageCommentStore.updateCommentText}
        editingCommentId={manageCommentStore.editingCommentId}
        commentInputText={manageCommentStore.commentInputTextSidebar}
    />
</div>

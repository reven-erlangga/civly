<script lang="ts">
    import CommentsSidebar from "../components/CommentsSidebar.svelte";
    import Toolbar from "$lib/components/molecules/Toolbar.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { audioListenerStore } from "../stores/audio-listener.store.svelte";
    import { zoomControlStore } from "../stores/zoom-control.store.svelte";
    import { manageCommentStore } from "../stores/manage-comment.store.svelte";
    import { scrollControlStore } from "../stores/scroll-control.store.svelte";
    import { documentActionStore } from "../stores/document-action.store.svelte";
    import type { ProjectFile } from "$lib/stores/projects.svelte";
    import type {
        PdfPage as PdfPageType,
        PdfDocBlock,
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

    let pdfPagesData = $state<PdfPageType[]>([
        {
            pageNumber: 1,
            blocks: [
                {
                    id: "p1-b1",
                    type: "h2",
                    text: "DOKUMEN SPK PEKERJAAN STRUKTUR JEMBATAN",
                },
                {
                    id: "p1-b2",
                    type: "subtitle",
                    text: "Nomor Kontrak: SPK-3029/BINAMARGA/2026",
                },
                {
                    id: "p1-b3",
                    type: "h4",
                    text: "BAB I. KETENTUAN UMUM KONTRAK",
                },
                {
                    id: "p1-b4",
                    type: "p",
                    text: "Surat Perjanjian Kerja (SPK) ini mengatur pelaksanaan pengadaan konstruksi fisik Jembatan Beton Prategang Way Sekampung sepanjang 120 meter.",
                },
                { id: "p1-b5", type: "h4", text: "BAB II. JADWAL PELAKSANAAN" },
                {
                    id: "p1-b6",
                    type: "p",
                    text: "Pekerjaan wajib diselesaikan dalam jangka waktu 180 (seratus delapan puluh) hari kalender sejak SPMK diterbitkan.",
                },
            ],
        },
        {
            pageNumber: 2,
            blocks: [
                {
                    id: "p2-b1",
                    type: "h4",
                    text: "BAB III. MUTU BAHAN & METODE KERJA",
                },
                {
                    id: "p2-b2",
                    type: "p",
                    text: "Seluruh penyediaan beton menggunakan Ready Mix kelas mutu tinggi K-350 dari Batching Plant yang terverifikasi.",
                },
                {
                    id: "p2-b3",
                    type: "p",
                    text: "Metode erection girder wajib didahului dengan metode pengangkatan gantry crane yang aman.",
                },
                {
                    id: "p2-b4",
                    type: "h4",
                    text: "BAB IV. PEMBAYARAN DAN TERM KONTRAK",
                },
                {
                    id: "p2-b5",
                    type: "p",
                    text: "Sistem pembayaran diatur berdasarkan metode bulanan dengan melampirkan Berita Acara Progress Fisik.",
                },
            ],
        },
        {
            pageNumber: 3,
            blocks: [
                {
                    id: "p3-b1",
                    type: "h4",
                    text: "BAB V. PEKERJAAN TAMBAH KURANG (CCO)",
                },
                {
                    id: "p3-b2",
                    type: "p",
                    text: "Pekerjaan tambah kurang hanya dapat dilaksanakan berdasarkan justifikasi teknis dan perintah tertulis PPK.",
                },
                {
                    id: "p3-b3",
                    type: "p",
                    text: "Perubahan volume tidak boleh melebihi batas kumulatif 10% sesuai regulasi yang berlaku.",
                },
            ],
        },
        {
            pageNumber: 4,
            blocks: [
                {
                    id: "p4-b1",
                    type: "h4",
                    text: "BAB VI. KETENTUAN SERAH TERIMA & PEMELIHARAAN",
                },
                {
                    id: "p4-b2",
                    type: "p",
                    text: "Setelah pekerjaan selesai 100%, penyedia mengajukan permohonan PHO. Panitia akan melakukan uji fungsi sebelum disetujui.",
                },
                {
                    id: "p4-b3",
                    type: "p",
                    text: "Masa pemeliharaan berlaku 180 hari kalender, penyedia wajib memperbaiki kerusakan sebelum FHO.",
                },
            ],
        },
    ]);

    function escapeHtml(text: string): string {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function renderHighlights(block: PdfDocBlock) {
        const bh = highlights
            .filter((h: any) => h.paraId === block.id)
            .sort((a: any, b: any) => a.startOffset - b.startOffset);
        if (bh.length === 0) return block.text;
        let r = "",
            li = 0;
        for (const h of bh) {
            if (h.startOffset >= li && h.startOffset < block.text.length) {
                r += escapeHtml(block.text.substring(li, h.startOffset));
                const ht = block.text.substring(
                    h.startOffset,
                    Math.min(h.endOffset, block.text.length),
                );
                const commentAttr = h.comment
                    ? ` data-comment-id="${h.id}"`
                    : "";
                r += `<span class="doc-highlight hl-${h.color || "yellow"}" data-highlight-id="${h.id}"${commentAttr}>${escapeHtml(ht)}</span>`;
                li = Math.min(h.endOffset, block.text.length);
            }
        }
        if (li < block.text.length) r += escapeHtml(block.text.substring(li));
        return r;
    }

    function formatTimeDisplay(seconds: number): string {
        if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
        return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
    }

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
                        title="Unduh Dokumen"
                    >
                        <DynamicIcon name="m-download" size={14} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onclick={documentActionStore.printDocument}
                        title="Cetak Dokumen"
                    >
                        <DynamicIcon name="m-print" size={14} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onclick={() => documentActionStore.shareDocument(file)}
                        title="Bagikan Dokumen"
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
                        <span>Kembali</span>
                    </Button>
                {/if}
            {/snippet}
        </Toolbar>

        <!-- PDF Toolbar -->
        <div
            class="flex items-center gap-3 px-4 py-2 border-b border-(--glass-border) shrink-0 bg-(--bg-main)"
        >
            <span class="text-[12px] font-bold text-(--text-dim)"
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
                    class="text-[12px] font-extrabold text-(--text-main) min-w-[40px] text-center"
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

        <!-- PDF Content -->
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
                            class="flex items-center gap-1 px-2 py-1 rounded-[6px] border-none bg-transparent text-white text-[11px] font-bold cursor-pointer hover:bg-white/10"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                width="12"
                                height="12"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="2.5"
                                ><path
                                    d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                                /></svg
                            >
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
                                class="bg-white/10 border border-white/20 rounded-[6px] px-2 py-1 text-white text-[12px] font-bold outline-none w-[160px]"
                            />
                            {#if !audioListenerStore.recordedAudioUrl && !audioListenerStore.isRecording}
                                <button
                                    onclick={() =>
                                        audioListenerStore.startRecording()}
                                    class="p-1 rounded-[6px] border-none bg-transparent text-[#ef4444] cursor-pointer hover:bg-white/10"
                                    title="Rekam Suara"
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        width="14"
                                        height="14"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="2.5"
                                        ><path
                                            d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"
                                        /><path
                                            d="M19 10v2a7 7 0 0 1-14 0v-2"
                                        /><line
                                            x1="12"
                                            y1="19"
                                            x2="12"
                                            y2="23"
                                        /><line
                                            x1="8"
                                            y1="23"
                                            x2="16"
                                            y2="23"
                                        /></svg
                                    >
                                </button>
                            {:else if audioListenerStore.isRecording}
                                <div class="flex items-center gap-2">
                                    <span
                                        class="w-[8px] h-[8px] rounded-full bg-[#ef4444] animate-pulse"
                                    ></span>
                                    <span
                                        class="text-white text-[11px] font-bold"
                                        >{formatTimeDisplay(
                                            audioListenerStore.recordDuration,
                                        )}</span
                                    >
                                    <button
                                        onclick={audioListenerStore.stopRecording}
                                        class="px-2 py-0.5 rounded-[4px] border-none bg-[#ef4444] text-white text-[10px] font-bold cursor-pointer"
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
                                            <svg
                                                viewBox="0 0 24 24"
                                                width="10"
                                                height="10"
                                                fill="currentColor"
                                                ><rect
                                                    x="6"
                                                    y="4"
                                                    width="4"
                                                    height="16"
                                                /><rect
                                                    x="14"
                                                    y="4"
                                                    width="4"
                                                    height="16"
                                                /></svg
                                            >
                                        {:else}
                                            <svg
                                                viewBox="0 0 24 24"
                                                width="10"
                                                height="10"
                                                fill="currentColor"
                                                ><polygon
                                                    points="5 3 19 12 5 21 5 3"
                                                /></svg
                                            >
                                        {/if}
                                    </button>
                                    <span class="text-white text-[10px]"
                                        >{formatTimeDisplay(
                                            audioListenerStore.recordedAudioDuration,
                                        )}</span
                                    >
                                    <button
                                        onclick={audioListenerStore.clearDraft}
                                        aria-label="Hapus draf rekaman"
                                        title="Hapus"
                                        class="p-1 rounded-[4px] border-none bg-transparent text-white/60 cursor-pointer hover:text-white"
                                    >
                                        <svg
                                            viewBox="0 0 24 24"
                                            width="10"
                                            height="10"
                                            fill="none"
                                            stroke="currentColor"
                                            stroke-width="2.5"
                                            ><line
                                                x1="18"
                                                y1="6"
                                                x2="6"
                                                y2="18"
                                            /><line
                                                x1="6"
                                                y1="6"
                                                x2="18"
                                                y2="18"
                                            /></svg
                                        >
                                    </button>
                                </div>
                            {/if}
                            <div class="flex gap-1">
                                <select
                                    bind:value={
                                        manageCommentStore.draftHighlightColor
                                    }
                                    class="bg-white/10 border border-white/20 rounded-[4px] text-white text-[10px] p-0.5 outline-none"
                                >
                                    <option value="yellow">Kuning</option>
                                    <option value="green">Hijau</option>
                                    <option value="blue">Biru</option>
                                    <option value="pink">Pink</option>
                                </select>
                                <button
                                    onclick={() =>
                                        manageCommentStore.saveComment(
                                            projectId,
                                            fileName,
                                        )}
                                    class="px-2 py-0.5 rounded-[4px] border-none bg-(--accent) text-white text-[10px] font-bold cursor-pointer"
                                    >Simpan</button
                                >
                                <button
                                    onclick={() => {
                                        manageCommentStore.clearSelection();
                                        audioListenerStore.stopRecording();
                                    }}
                                    class="px-2 py-0.5 rounded-[4px] border border-white/20 bg-transparent text-white text-[10px] font-bold cursor-pointer"
                                    >Batal</button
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
                {#each pdfPagesData as page}
                    <div
                        class="bg-white p-8 w-[794px] min-h-[1123px] mx-auto shadow-[0_2px_8px_rgba(0,0,0,0.12)] flex flex-col"
                    >
                        <div
                            class="text-[10px] font-bold text-gray-300 mb-2 text-right"
                        >
                            CIVLY SYSTEM
                        </div>
                        {#each page.blocks as block}
                            {#if block.type === "h2"}
                                <h2
                                    data-block-id={block.id}
                                    class="text-[16px] font-black text-gray-900 mb-3"
                                >
                                    {@html renderHighlights(block)}
                                </h2>
                            {:else if block.type === "h4"}
                                <h4
                                    data-block-id={block.id}
                                    class="text-[13px] font-extrabold text-gray-800 mt-3 mb-1.5"
                                >
                                    {@html renderHighlights(block)}
                                </h4>
                            {:else if block.type === "subtitle"}
                                <p
                                    data-block-id={block.id}
                                    class="text-[12px] font-bold text-gray-500 mb-3"
                                >
                                    {@html renderHighlights(block)}
                                </p>
                            {:else}
                                <p
                                    data-block-id={block.id}
                                    class="text-[12px] font-medium text-gray-700 leading-relaxed mb-1"
                                >
                                    {@html renderHighlights(block)}
                                </p>
                            {/if}
                        {/each}
                        <div
                            class="mt-auto pt-3 border-t border-gray-200 text-[10px] text-gray-400 font-bold"
                        >
                            Halaman {page.pageNumber} dari {pdfPagesData.length}
                        </div>
                    </div>
                {/each}
            </div>
        </div>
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

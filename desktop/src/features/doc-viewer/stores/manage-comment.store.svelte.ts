import type { BaseResponse } from "../../../shared/type/response.type";
import { highlightStore } from "$lib/stores/highlightStore.svelte";
import { audioListenerStore } from "./audio-listener.store.svelte";
import { scrollControlStore } from "./scroll-control.store.svelte";

export interface CommentRequest {
    defaultColor?: string;
}

export interface SelectionRange {
    paraId: string;
    startOffset: number;
    endOffset: number;
    text: string;
}

export interface CommentData {
    selectionToolbarVisible: boolean;
    selectionToolbarX: number;
    selectionToolbarY: number;
    currentSelectionRange: SelectionRange | null;
    showCommentEditor: boolean;
    commentInputText: string;
    draftHighlightColor: string;
    editingCommentId: string | null;
    commentInputTextSidebar: string;
}

export class ManageCommentStore {
    request = $state<CommentRequest>({
        defaultColor: "yellow"
    });

    response = $state<BaseResponse<CommentData>>({
        data: {
            selectionToolbarVisible: false,
            selectionToolbarX: 0,
            selectionToolbarY: 0,
            currentSelectionRange: null,
            showCommentEditor: false,
            commentInputText: "",
            draftHighlightColor: "yellow",
            editingCommentId: null,
            commentInputTextSidebar: ""
        },
        meta: {
            loading: false,
            status: "idle",
            message: "Comment store ready"
        },
        errors: []
    });

    // Backward-compatibility getters
    get selectionToolbarVisible() { return this.response.data?.selectionToolbarVisible || false; }
    get selectionToolbarX() { return this.response.data?.selectionToolbarX || 0; }
    get selectionToolbarY() { return this.response.data?.selectionToolbarY || 0; }
    get currentSelectionRange() { return this.response.data?.currentSelectionRange || null; }
    get showCommentEditor() { return this.response.data?.showCommentEditor || false; }
    get commentInputText() { return this.response.data?.commentInputText || ""; }
    set commentInputText(val: string) { if (this.response.data) this.response.data.commentInputText = val; }
    get draftHighlightColor() { return this.response.data?.draftHighlightColor || "yellow"; }
    set draftHighlightColor(val: string) { if (this.response.data) this.response.data.draftHighlightColor = val; }
    get editingCommentId() { return this.response.data?.editingCommentId || null; }
    get commentInputTextSidebar() { return this.response.data?.commentInputTextSidebar || ""; }
    set commentInputTextSidebar(val: string) { if (this.response.data) this.response.data.commentInputTextSidebar = val; }

    // Helper offsets calculation
    private getAbsoluteOffsets(root: HTMLElement, range: Range) {
        let startOffset = 0, endOffset = 0, foundStart = false, foundEnd = false, currentLength = 0;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
            if (node === range.startContainer) { startOffset = currentLength + range.startOffset; foundStart = true; }
            if (node === range.endContainer) { endOffset = currentLength + range.endOffset; foundEnd = true; }
            currentLength += node.nodeValue?.length || 0;
        }
        if (foundStart && foundEnd) return { startOffset, endOffset };
        return null;
    }

    handleSelectionChange = (pdfPagesData: any[], pdfContentEl: HTMLElement | null) => {
        if (!this.response.data) return;
        if (!this.response.data.selectionToolbarVisible) this.response.data.showCommentEditor = false;
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
            this.clearSelection();
            return;
        }
        const range = selection.getRangeAt(0);
        let sc: Node | null = range.startContainer; if (sc.nodeType === Node.TEXT_NODE) sc = sc.parentNode;
        let ec: Node | null = range.endContainer; if (ec.nodeType === Node.TEXT_NODE) ec = ec.parentNode;
        const sb = (sc as HTMLElement)?.closest("[data-block-id]");
        const eb = (ec as HTMLElement)?.closest("[data-block-id]");
        if (!sb || !eb || sb !== eb) { this.clearSelection(); return; }
        const paraId = sb.getAttribute("data-block-id")!;
        const block = pdfPagesData.flatMap((p) => p.blocks).find((b) => b.id === paraId);
        if (!block) return;
        const offsets = this.getAbsoluteOffsets(sb as HTMLElement, range);
        if (!offsets) return;
        const text = block.text.substring(offsets.startOffset, offsets.endOffset);
        if (!text.trim()) { this.clearSelection(); return; }

        this.response.data.currentSelectionRange = { paraId, startOffset: offsets.startOffset, endOffset: offsets.endOffset, text };
        const rect = range.getBoundingClientRect();
        if (pdfContentEl) {
            const cr = pdfContentEl.getBoundingClientRect();
            this.response.data.selectionToolbarX = rect.left + rect.width / 2 - cr.left + pdfContentEl.scrollLeft;
            this.response.data.selectionToolbarY = rect.top - cr.top + pdfContentEl.scrollTop - 8;
            this.response.data.selectionToolbarVisible = true;
        }
    };

    handleContextMenu = (e: MouseEvent, pdfPagesData: any[], pdfContentEl: HTMLElement | null) => {
        if (!this.response.data) return;
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
        const range = sel.getRangeAt(0);
        let sc: Node | null = range.startContainer; if (sc.nodeType === Node.TEXT_NODE) sc = sc.parentNode;
        let ec: Node | null = range.endContainer; if (ec.nodeType === Node.TEXT_NODE) ec = ec.parentNode;
        const sb = (sc as HTMLElement)?.closest("[data-block-id]"); const eb = (ec as HTMLElement)?.closest("[data-block-id]");
        if (!sb || !eb || sb !== eb) return;
        const paraId = sb.getAttribute("data-block-id")!;
        const block = pdfPagesData.flatMap((p) => p.blocks).find((b) => b.id === paraId);
        if (!block) return;
        const offsets = this.getAbsoluteOffsets(sb as HTMLElement, range);
        if (!offsets) return;
        const text = block.text.substring(offsets.startOffset, offsets.endOffset);
        if (!text.trim()) return;
        this.response.data.currentSelectionRange = { paraId, startOffset: offsets.startOffset, endOffset: offsets.endOffset, text };
        e.preventDefault();
        if (pdfContentEl) {
            const rect = range.getBoundingClientRect();
            const cr = pdfContentEl.getBoundingClientRect();
            this.response.data.selectionToolbarX = rect.left + rect.width / 2 - cr.left + pdfContentEl.scrollLeft;
            this.response.data.selectionToolbarY = rect.top - cr.top + pdfContentEl.scrollTop - 8;
            this.response.data.selectionToolbarVisible = true;
        }
    };

    applyHighlight = (color: string, projectId: string, fileName: string) => {
        if (!this.response.data || !this.response.data.currentSelectionRange || !projectId || !fileName) return;
        highlightStore.addHighlight({
            projectId,
            fileName,
            paraId: this.response.data.currentSelectionRange.paraId,
            startOffset: this.response.data.currentSelectionRange.startOffset,
            endOffset: this.response.data.currentSelectionRange.endOffset,
            text: this.response.data.currentSelectionRange.text,
            color
        });
        this.clearSelection();
    };

    openCommentInput = () => {
        if (!this.response.data) return;
        this.response.data.showCommentEditor = true;
        this.response.data.commentInputText = "";
        audioListenerStore.clearDraft();
    };

    saveComment = (projectId: string, fileName: string) => {
        if (!this.response.data || !this.response.data.currentSelectionRange || !projectId || !fileName) return;
        const hasText = this.response.data.commentInputText.trim().length > 0;
        const hasAudio = audioListenerStore.recordedAudioUrl !== null;
        if (!hasText && !hasAudio) return;
        highlightStore.addHighlight({
            projectId,
            fileName,
            paraId: this.response.data.currentSelectionRange.paraId,
            startOffset: this.response.data.currentSelectionRange.startOffset,
            endOffset: this.response.data.currentSelectionRange.endOffset,
            text: this.response.data.currentSelectionRange.text,
            color: this.response.data.draftHighlightColor,
            comment: hasText ? this.response.data.commentInputText.trim() : undefined,
            audioUrl: audioListenerStore.recordedAudioUrl || undefined,
            audioDuration: audioListenerStore.recordedAudioUrl ? audioListenerStore.recordedAudioDuration : undefined,
            audioTranscript: audioListenerStore.recordedAudioUrl && audioListenerStore.draftTranscript ? audioListenerStore.draftTranscript : undefined
        });
        audioListenerStore.clearDraft();
        this.clearSelection();
    };

    clearSelection = () => {
        if (!this.response.data) return;
        this.response.data.selectionToolbarVisible = false;
        this.response.data.showCommentEditor = false;
        this.response.data.currentSelectionRange = null;
        window.getSelection()?.removeAllRanges();
    };

    startEditComment = (id: string, text: string) => {
        if (!this.response.data) return;
        this.response.data.editingCommentId = id;
        this.response.data.commentInputTextSidebar = text;
    };

    updateCommentText = (id: string) => {
        if (!this.response.data) return;
        if (id === "__cancel__") {
            this.response.data.editingCommentId = null;
            this.response.data.commentInputTextSidebar = "";
            return;
        }
        highlightStore.updateComment(id, this.response.data.commentInputTextSidebar);
        this.response.data.editingCommentId = null;
        this.response.data.commentInputTextSidebar = "";
    };

    scrollToHighlight = (paraId: string) => {
        scrollControlStore.scrollToHighlight(paraId);
    };

    removeHighlight = (id: string) => {
        highlightStore.removeHighlight(id);
    };
}

export const manageCommentStore = new ManageCommentStore();

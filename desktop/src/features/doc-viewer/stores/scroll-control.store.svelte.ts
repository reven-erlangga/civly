import type { BaseResponse } from "../../../shared/type/response.type";

export interface ScrollRequest {
    behavior?: ScrollBehavior;
    block?: ScrollLogicalPosition;
}

export interface ScrollData {
    scrollTop: number;
    activeHighlightId: string | null;
}

export class ScrollControlStore {
    request = $state<ScrollRequest>({
        behavior: "smooth",
        block: "center"
    });

    response = $state<BaseResponse<ScrollData>>({
        data: {
            scrollTop: 0,
            activeHighlightId: null
        },
        meta: {
            loading: false,
            status: "idle",
            message: "Scroll control ready"
        },
        errors: []
    });

    containerEl = $state<HTMLElement | null>(null);

    // Backward-compatibility getter
    get pdfContentEl() { return this.containerEl; }
    set pdfContentEl(el: HTMLElement | null) { this.containerEl = el; }

    scrollToHighlight = (paraId: string) => {
        const el = document.querySelector(`[data-block-id="${paraId}"]`) || document.querySelector(`[data-cell-id="${paraId}"]`);
        if (el) {
            el.scrollIntoView({ behavior: this.request.behavior || "smooth", block: this.request.block || "center" });
            el.classList.add("pulse-highlight");
            if (this.response.data) this.response.data.activeHighlightId = paraId;
            setTimeout(() => {
                el.classList.remove("pulse-highlight");
                if (this.response.data) this.response.data.activeHighlightId = null;
            }, 2000);
        }
    };

    scrollToTop = () => {
        if (this.containerEl) {
            this.containerEl.scrollTo({ top: 0, behavior: this.request.behavior || "smooth" });
        }
    };

    scrollToBottom = () => {
        if (this.containerEl) {
            this.containerEl.scrollTo({ top: this.containerEl.scrollHeight, behavior: this.request.behavior || "smooth" });
        }
    };

    onContainerScroll = (e: Event) => {
        if (!this.response.data) return;
        const target = e.target as HTMLElement;
        this.response.data.scrollTop = target.scrollTop;
    };
}

export const scrollControlStore = new ScrollControlStore();

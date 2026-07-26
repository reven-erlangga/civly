import type { BaseResponse } from "../../../shared/type/response.type";

export interface ZoomRequest {
    step?: number;
    minZoom?: number;
    maxZoom?: number;
}

export interface ZoomData {
    zoomLevel: number;
    currentPage: number;
    totalPages: number;
}

export class ZoomControlStore {
    // ---- Config / Request Options ---- //
    request = $state<ZoomRequest>({
        step: 25,
        minZoom: 50,
        maxZoom: 200
    });

    // ---- Zoom Response State ---- //
    response = $state<BaseResponse<ZoomData>>({
        data: {
            zoomLevel: 100,
            currentPage: 1,
            totalPages: 1
        },
        meta: {
            loading: false,
            status: "idle",
            message: "Normal zoom"
        },
        errors: []
    });

    // Backward-compatibility getters for template access
    get pdfZoomLevel() { return this.response.data?.zoomLevel || 100; }
    get currentPdfPage() { return this.response.data?.currentPage || 1; }

    // ---- Actions ---- //
    setTotalPages(total: number) {
        if (this.response.data) {
            this.response.data.totalPages = total;
        }
    }

    zoomIn = () => {
        if (!this.response.data) return;
        const step = this.request.step || 25;
        const max = this.request.maxZoom || 200;
        if (this.response.data.zoomLevel < max) {
            this.response.data.zoomLevel += step;
            this.response.meta = { loading: false, status: "success", message: `Zoom ${this.response.data.zoomLevel}%` };
        }
    };

    zoomOut = () => {
        if (!this.response.data) return;
        const step = this.request.step || 25;
        const min = this.request.minZoom || 50;
        if (this.response.data.zoomLevel > min) {
            this.response.data.zoomLevel -= step;
            this.response.meta = { loading: false, status: "success", message: `Zoom ${this.response.data.zoomLevel}%` };
        }
    };

    resetZoom = () => {
        if (!this.response.data) return;
        this.response.data.zoomLevel = 100;
        this.response.meta = { loading: false, status: "idle", message: "Reset zoom 100%" };
    };

    handlePdfScroll = (e: Event, totalPages: number = 1) => {
        if (!this.response.data) return;
        const container = e.target as HTMLElement;
        const calculatedPage = Math.min(
            totalPages,
            Math.max(1, Math.round(container.scrollTop / 920) + 1)
        );
        this.response.data.currentPage = calculatedPage;
        this.response.data.totalPages = totalPages;
    };
}

export const zoomControlStore = new ZoomControlStore();

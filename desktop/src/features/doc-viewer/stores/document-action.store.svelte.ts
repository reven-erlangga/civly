import type { BaseResponse } from "../../../shared/type/response.type";
import type { ProjectFile } from "$lib/stores/projects.svelte";

export interface DocumentActionRequest {
    fileName?: string;
    fileUrl?: string;
}

export interface DocumentActionData {
    isDownloading: boolean;
    isPrinting: boolean;
    isSharing: boolean;
    shareUrl: string | null;
}

export class DocumentActionStore {
    request = $state<DocumentActionRequest>({});

    response = $state<BaseResponse<DocumentActionData>>({
        data: {
            isDownloading: false,
            isPrinting: false,
            isSharing: false,
            shareUrl: null
        },
        meta: {
            loading: false,
            status: "idle",
            message: "Ready"
        },
        errors: []
    });

    downloadFile = (file: ProjectFile) => {
        if (!this.response.data) return;
        this.response.data.isDownloading = true;
        this.response.meta = { loading: true, status: "loading", message: `Mengunduh ${file.name}...` };

        setTimeout(() => {
            const content = file.content || `Dokumen: ${file.name}\nUkuran: ${file.size || 'N/A'}`;
            const blob = new Blob([content], { type: "application/pdf" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = file.name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            if (this.response.data) this.response.data.isDownloading = false;
            this.response.meta = { loading: false, status: "success", message: `Berhasil mengunduh ${file.name}` };
        }, 600);
    };

    printDocument = () => {
        if (!this.response.data) return;
        this.response.data.isPrinting = true;
        this.response.meta = { loading: true, status: "loading", message: "Mempersiapkan pencetakan..." };

        setTimeout(() => {
            window.print();
            if (this.response.data) this.response.data.isPrinting = false;
            this.response.meta = { loading: false, status: "idle", message: "Proses cetak dipicu." };
        }, 300);
    };

    shareDocument = async (file: ProjectFile) => {
        if (!this.response.data) return;
        this.response.data.isSharing = true;
        const shareData = {
            title: file.name,
            text: `Lihat dokumen ${file.name} di Civly.`,
            url: window.location.href
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
                this.response.meta = { loading: false, status: "success", message: "Berhasil dibagikan." };
            } catch {
                this.response.meta = { loading: false, status: "idle", message: "Batal membagikan." };
            }
        } else {
            try {
                await navigator.clipboard.writeText(window.location.href);
                this.response.data.shareUrl = window.location.href;
                this.response.meta = { loading: false, status: "success", message: "Tautan dokumen berhasil disalin ke clipboard." };
            } catch {
                this.response.meta = { loading: false, status: "error", message: "Gagal menyalin tautan." };
            }
        }
        this.response.data.isSharing = false;
    };
}

export const documentActionStore = new DocumentActionStore();

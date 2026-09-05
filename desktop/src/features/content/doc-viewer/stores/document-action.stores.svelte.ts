import type { BaseResponse } from "@shared/type/response.type";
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

        // Real document with a remote URL: fetch the bytes and save them.
        if (file.url) {
            fetch(file.url)
                .then((res) => {
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    return res.blob();
                })
                .then((blob) => {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = file.name;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    this.response.meta = { loading: false, status: "success", message: `Berhasil mengunduh ${file.name}` };
                })
                .catch(() => {
                    // Fallback: open the file in the external viewer.
                    this.openExternal(file.url!);
                    this.response.meta = { loading: false, status: "success", message: "Dibuka di penampil eksternal." };
                })
                .finally(() => {
                    if (this.response.data) this.response.data.isDownloading = false;
                });
            return;
        }

        setTimeout(() => {
            const content = file.content || `Dokumen: ${file.name}\nUkuran: ${file.size || 'N/A'}`;
            const blob = new Blob([content], { type: "text/plain" });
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

    printDocument = (file: ProjectFile) => {
        if (!this.response.data) return;
        this.response.data.isPrinting = true;
        this.response.meta = { loading: true, status: "loading", message: "Mempersiapkan pencetakan..." };

        // Real document: open it in the external viewer where print is available.
        if (file.url) {
            this.openExternal(file.url);
            this.response.data.isPrinting = false;
            this.response.meta = { loading: false, status: "idle", message: "Dibuka di penampil eksternal." };
            return;
        }

        setTimeout(() => {
            window.print();
            if (this.response.data) this.response.data.isPrinting = false;
            this.response.meta = { loading: false, status: "idle", message: "Proses cetak dipicu." };
        }, 300);
    };

    shareDocument = async (file: ProjectFile) => {
        if (!this.response.data) return;
        this.response.data.isSharing = true;
        const shareUrl = file.url || window.location.href;
        const shareData = {
            title: file.name,
            text: `Lihat dokumen ${file.name} di Civly.`,
            url: shareUrl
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
                await navigator.clipboard.writeText(shareUrl);
                this.response.data.shareUrl = shareUrl;
                this.response.meta = { loading: false, status: "success", message: "Tautan dokumen berhasil disalin ke clipboard." };
            } catch {
                this.response.meta = { loading: false, status: "error", message: "Gagal menyalin tautan." };
            }
        }
        this.response.data.isSharing = false;
    };

    // Open a remote document URL in the system's external viewer.
    private openExternal = (url: string) => {
        import("@tauri-apps/plugin-opener").then(({ openUrl }) =>
            openUrl(url).catch(() => {
                window.open(url, "_blank");
            }),
        );
    };
}

export const documentActionStore = new DocumentActionStore();

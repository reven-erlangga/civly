import type { BaseResponse } from "@shared/type/response.type";
import type { ProjectFile } from "$lib/stores/projects/projects.svelte";
import { invoke } from "@tauri-apps/api/core";
import { toastState } from "$lib/stores/toast/toast.svelte";
import { t } from "$lib/utils/i18n";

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

    downloadFile = async (file: ProjectFile) => {
        if (!this.response.data) return;
        this.response.data.isDownloading = true;
        this.response.meta = { loading: true, status: "loading", message: `Mengunduh ${file.name}...` };

        // 1. Try native Tauri save to Downloads folder
        try {
            const isBase64 = typeof file.content === "string" && file.content.startsWith("data:");
            const savedPath = await invoke<string>("save_file_to_downloads", {
                fileName: file.name,
                base64Content: isBase64 ? file.content : null,
                textContent: !isBase64 ? (file.content || file.ocrText || null) : null,
            });
            if (savedPath) {
                this.response.meta = { loading: false, status: "success", message: `Disimpan di folder Downloads (${file.name})` };
                return;
            }
        } catch {
            // fallback to web download
        }

        try {
            if (file.url && file.url.startsWith("http")) {
                try {
                    const res = await fetch(file.url);
                    if (res.ok) {
                        const blob = await res.blob();
                        const blobUrl = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = blobUrl;
                        a.download = file.name;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
                        this.response.meta = { loading: false, status: "success", message: t('docViewer.downloadedNamed', { name: file.name }) };
                        return;
                    }
                } catch {
                    // fallback
                }
            }

            const rawContent = file.content || file.ocrText || `Dokumen: ${file.name}\n${t('docViewer.shareSize')}: ${file.size || 'N/A'}\n${t('docViewer.shareUploaded')}: ${file.uploadedAt || ''}`;
            let blob: Blob;

            if (typeof rawContent === "string" && rawContent.startsWith("data:")) {
                const parts = rawContent.split(",");
                const byteString = atob(parts[1] || "");
                const mimeString = parts[0].split(":")[1].split(";")[0];
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let i = 0; i < byteString.length; i++) {
                    ia[i] = byteString.charCodeAt(i);
                }
                blob = new Blob([ab], { type: mimeString });
            } else {
                let mimeType = "application/octet-stream";
                const ext = (file.name.split('.').pop() || file.type || "").toLowerCase();
                if (ext === "pdf") mimeType = "application/pdf";
                else if (ext === "xlsx" || ext === "xls") mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
                else if (ext === "csv") mimeType = "text/csv";
                else if (["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext)) mimeType = `image/${ext === "jpg" ? "jpeg" : ext}`;
                else mimeType = "text/plain";
                blob = new Blob([rawContent], { type: mimeType });
            }

            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = file.name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 2000);
            this.response.meta = { loading: false, status: "success", message: t('docViewer.downloadedNamed', { name: file.name }) };
        } catch {
            if (file.url) {
                this.openExternal(file.url);
            }
            this.response.meta = { loading: false, status: "error", message: t('docViewer.downloadFailed') };
        } finally {
            if (this.response.data) this.response.data.isDownloading = false;
        }
    };

    printDocument = async (file: ProjectFile) => {
        if (!this.response.data) return;
        this.response.data.isPrinting = true;
        this.response.meta = { loading: true, status: "loading", message: "Mempersiapkan pencetakan..." };

        // 1. Try native Tauri print / open with system Preview
        try {
            const isBase64 = typeof file.content === "string" && file.content.startsWith("data:");
            await invoke("print_document_native", {
                fileName: file.name,
                base64Content: isBase64 ? file.content : null,
                textContent: !isBase64 ? (file.content || file.ocrText || null) : null,
            });
            this.response.meta = { loading: false, status: "idle", message: "Dokumen dibuka untuk dicetak." };
            return;
        } catch {
            // fallback to web print
        }

        try {
            const ext = (file.name.split('.').pop() || file.type || "").toUpperCase();
            const iframe = document.createElement("iframe");
            iframe.style.position = "fixed";
            iframe.style.right = "0";
            iframe.style.bottom = "0";
            iframe.style.width = "0";
            iframe.style.height = "0";
            iframe.style.border = "none";
            document.body.appendChild(iframe);

            const iframeDoc = iframe.contentWindow?.document;
            if (!iframeDoc) {
                window.print();
                return;
            }

            let bodyContent = "";
            const content = file.ocrText || file.content;
            if (content) {
                bodyContent = `
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #111;">
                        <h2 style="margin: 0 0 6px; border-bottom: 2px solid #111; padding-bottom: 8px;">${file.name}</h2>
                        <p style="font-size: 12px; color: #666; margin: 0 0 20px;">${t('docViewer.shareType')}: ${file.type || ext} • ${t('docViewer.shareSize')}: ${file.size || 'N/A'} • ${t('docViewer.shareUploaded')}: ${file.uploadedAt || '-'}</p>
                        <div style="white-space: pre-wrap; font-size: 13px; line-height: 1.6; color: #222;">${content}</div>
                    </div>
                `;
            } else if (file.url) {
                bodyContent = `
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #111;">
                        <h2 style="margin: 0 0 6px; border-bottom: 2px solid #111; padding-bottom: 8px;">${file.name}</h2>
                        <p style="font-size: 12px; color: #666; margin: 0 0 20px;">Lampiran Dokumen Pengadaan</p>
                        <iframe src="${file.url}" style="width: 100%; height: 85vh; border: none;"></iframe>
                    </div>
                `;
            } else {
                bodyContent = `
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #111;">
                        <h2 style="margin: 0 0 6px; border-bottom: 2px solid #111; padding-bottom: 8px;">${file.name}</h2>
                        <p style="font-size: 12px; color: #666; margin: 0 0 20px;">${t('docViewer.shareType')}: ${file.type || ext} • ${t('docViewer.shareSize')}: ${file.size || 'N/A'} • ${t('docViewer.shareUploaded')}: ${file.uploadedAt || '-'}</p>
                        <p style="font-size: 13px; color: #444;">${t('docViewer.shareCaption')}</p>
                    </div>
                `;
            }

            iframeDoc.open();
            iframeDoc.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>${file.name}</title>
                    <style>
                        @page { margin: 1.5cm; }
                        body { margin: 0; padding: 0; color: #111; background: #fff; }
                    </style>
                </head>
                <body>
                    ${bodyContent}
                </body>
                </html>
            `);
            iframeDoc.close();

            setTimeout(() => {
                iframe.contentWindow?.focus();
                iframe.contentWindow?.print();
                setTimeout(() => {
                    try {
                        document.body.removeChild(iframe);
                    } catch {}
                }, 3000);
            }, 300);

            this.response.meta = { loading: false, status: "idle", message: "Proses cetak dipicu." };
        } catch {
            window.print();
        } finally {
            if (this.response.data) this.response.data.isPrinting = false;
        }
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
                this.response.meta = { loading: false, status: "success", message: t('docViewer.shared') };
            } catch {
                this.response.meta = { loading: false, status: "idle", message: "Batal membagikan." };
            }
        } else {
            try {
                await navigator.clipboard.writeText(shareUrl);
                this.response.data.shareUrl = shareUrl;
                this.response.meta = { loading: false, status: "success", message: t('docViewer.linkCopied') };
            } catch {
                this.response.meta = { loading: false, status: "error", message: t('docViewer.copyLinkFailed') };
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

/**
 * Share a document and surface the outcome as a toast.
 *
 * Every viewer (PDF/Excel/Image/Txt) calls this: without it the share button
 * gave no feedback at all, so users could not tell whether the link had been
 * copied or the native share sheet had opened.
 */
export async function shareDocumentWithFeedback(file: ProjectFile): Promise<void> {
    await documentActionStore.shareDocument(file);
    const meta = documentActionStore.response.meta;
    if (!meta?.message) return;

    if (meta.status === "success") {
        toastState.show(meta.message, "success");
    } else if (meta.status === "error") {
        toastState.show(meta.message, "error");
    } else {
        // "Batal membagikan." — informational, not an error.
        toastState.show(meta.message, "info");
    }
}

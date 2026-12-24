<script lang="ts">
    import { onMount } from "svelte";
    import { invoke } from "@tauri-apps/api/core";
    import { fade, fly } from "svelte/transition";
    import { DynamicIcon, Button, Modal, Textarea, Skeleton } from "$lib/components/atoms";
    import { animations } from "$lib/guidelines";
    import { t, getLocaleTag } from "$lib/utils/i18n";
    import { tabsState } from "$lib/stores/tabs/tabs.svelte";
    import type { ProjectFile } from "$lib/stores/projects/projects.svelte";
    import { openPage } from "$lib/navigation/open-page";
    import DocViewer from "../../features/content/doc-viewer/Index.svelte";
    import {
        folders,
        docsByFolder,
        loading,
        error,
        load,
        saveDocument,
        type FolderDoc,
    } from "./files.stores";
    import { docLabel, fileExt } from "./files.utils";

    let selectedId = $state<string>("all");

    // Upload Modal State
    let showUploadModal = $state(false);
    let selectedFile = $state<File | null>(null);
    let docNotes = $state<string>("");
    let isUploading = $state(false);
    let uploadError = $state("");
    let fileInputRef = $state<HTMLInputElement | null>(null);

    // Active Preview File (using existing DocViewer)
    let { tab } = $props<{ tab: { id: string; path: string } }>();

    const params = $derived(
        new URLSearchParams(tab.path.includes("?") ? tab.path.split("?")[1] : ""),
    );
    const previewId = $derived(params.get("preview"));

    const visibleDocs = $derived(
        selectedId === "all"
            ? Object.values($docsByFolder).flat()
            : $docsByFolder[selectedId] ?? []
    );

    const allDocs = $derived(Object.values($docsByFolder).flat());

    // Once any data exists the page must never sit on its skeleton: a slow or
    // hung background refresh must not hide documents the user already has.
    const hasData = $derived(Object.keys($docsByFolder).length > 0);
    const showSkeleton = $derived($loading && !hasData);

    const previewDoc = $derived(
        previewId
            ? allDocs.find(
                  (doc) => doc.id === previewId || docLabel(doc) === previewId,
              ) ?? null
            : null,
    );

    function mimeFromName(name: string, type?: string): string {
        if (type && type.includes("/")) return type;
        const ext = fileExt(name).toLowerCase();
        switch (ext) {
            case "pdf": return "application/pdf";
            case "png": return "image/png";
            case "jpg":
            case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            case "gif": return "image/gif";
            case "svg": return "image/svg+xml";
            case "xlsx": return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            case "xls": return "application/vnd.ms-excel";
            case "csv": return "text/csv";
            case "md": return "text/markdown";
            default: return "text/plain";
        }
    }

    // Desktop uploads store only `storagePath`; read bytes on demand (never at boot).
    let loadedPreview = $state<{ id: string; source: string } | null>(null);
    let previewLoading = $state(false);

    $effect(() => {
        const doc = previewDoc;
        if (!doc) {
            loadedPreview = null;
            previewLoading = false;
            return;
        }
        const direct = doc.url || doc.content || "";
        if (direct || !doc.storagePath) {
            loadedPreview = null;
            previewLoading = false;
            return;
        }
        if (loadedPreview?.id === doc.id) return;
        let cancelled = false;
        previewLoading = true;
        invoke<string>("read_attachment_local", { path: doc.storagePath })
            .then((base64) => {
                if (cancelled) return;
                const mime = mimeFromName(docLabel(doc), doc.mimeType);
                loadedPreview = { id: doc.id, source: `data:${mime};base64,${base64}` };
            })
            .catch(() => {
                if (!cancelled) loadedPreview = null;
            })
            .finally(() => {
                if (!cancelled) previewLoading = false;
            });
        return () => {
            cancelled = true;
        };
    });

    const previewFile = $derived.by<ProjectFile | null>(() => {
        if (!previewDoc) return null;
        const fileName = docLabel(previewDoc);
        const source =
            previewDoc.url ||
            previewDoc.content ||
            (loadedPreview?.id === previewDoc.id ? loadedPreview.source : "");
        if (!source) return null;
        return {
            name: fileName,
            size: previewDoc.fileSize ? `${(previewDoc.fileSize / 1024).toFixed(1)} KB` : "",
            type: fileExt(fileName),
            uploadedAt: previewDoc.createdAt
                ? new Date(previewDoc.createdAt).toLocaleDateString(getLocaleTag())
                : "",
            url: source || undefined,
            content: source || undefined,
            ocrText: previewDoc.notes || undefined,
        };
    });

    function openDocument(doc: FolderDoc) {
        const fileName = docLabel(doc);
        const id = doc.id || fileName;
        // Open in its own tab so the document list stays where it is.
        openPage("files", {
            tabId: `preview-file-${id}`,
            path: `/files?preview=${encodeURIComponent(id)}`,
            title: fileName,
        });
    }

    function closePreview() {
        const previewTabId = tab.id;
        openPage("files");
        tabsState.closeTab(previewTabId);
    }

    function handleFileSelected(e: Event) {
        const target = e.target as HTMLInputElement;
        if (target.files && target.files.length > 0) {
            selectedFile = target.files[0];
            uploadError = "";
        }
    }

    async function handleSaveDocument() {
        if (!selectedFile) {
            uploadError = "Silakan pilih berkas dokumen terlebih dahulu.";
            return;
        }

        isUploading = true;
        uploadError = "";

        try {
            await saveDocument(selectedFile, docNotes);

            // Reset modal state
            showUploadModal = false;
            selectedFile = null;
            docNotes = "";
        } catch (err: any) {
            uploadError = err?.message || t('files.uploadFailed');
        } finally {
            isUploading = false;
        }
    }

    async function downloadDoc(doc: FolderDoc) {
        let source = doc.url || doc.content || "";
        if (!source && doc.storagePath) {
            try {
                const base64 = await invoke<string>("read_attachment_local", {
                    path: doc.storagePath,
                });
                const mime = mimeFromName(docLabel(doc), doc.mimeType);
                source = `data:${mime};base64,${base64}`;
            } catch {
                return;
            }
        }
        if (!source) return;
        const a = document.createElement("a");
        a.href = source;
        a.download = docLabel(doc);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    onMount(() => {
        // A preview tab can be opened directly; make sure the docs are loaded.
        if (Object.keys($docsByFolder).length === 0) void load();
        else loading.set(false);
    });
</script>

{#if previewFile}
    <div class="flex flex-col w-full h-full overflow-hidden" in:fade={{ duration: 150 }}>
        <DocViewer
            file={previewFile}
            projectId={previewDoc?.procurementId ?? ""}
            onBack={closePreview}
        />
    </div>
{:else if previewDoc && previewLoading}
    <div class="flex flex-1 items-center justify-center gap-2 text-(--text-dim)" aria-busy="true">
        <DynamicIcon name="m-spin" size={18} />
        <span class="text-[calc(13px*var(--text-scale))] font-bold">{t('common.loading')}</span>
    </div>
{:else if previewDoc && !previewFile}
    <div class="flex flex-col flex-1 items-center justify-center gap-3 text-(--text-dim)">
        <DynamicIcon name="m-alert" size={28} />
        <span class="text-[calc(13px*var(--text-scale))] font-bold">{t('files.previewFailed')}</span>
        <Button variant="secondary" size="sm" onclick={closePreview}>{t('common.back')}</Button>
    </div>
{:else}
    <div class="flex flex-col h-full w-full p-6 animate-up overflow-auto" in:fade>
        <div class="flex items-center justify-between gap-4 mb-5 shrink-0">
            <div>
                <h1 class="text-[calc(24px*var(--text-scale))] font-black text-(--text-main) tracking-tight m-0">{t('files.title')}</h1>
                <p class="text-[calc(13px*var(--text-scale))] font-medium text-(--text-dim) m-0 mt-0.5">{t('files.subtitle')}</p>
            </div>
            <div class="flex items-center gap-3">
                <Button
                    variant="primary"
                    size="md"
                    onclick={() => { showUploadModal = true; selectedFile = null; docNotes = ""; uploadError = ""; }}
                >
                    <DynamicIcon name="plus" size={16} />
                    <span>{t('files.addDocument')}</span>
                </Button>
                {#if showSkeleton}
                    <Skeleton class="h-[34px] w-24" radius="12px" />
                {:else}
                    <span class="px-3 py-1.5 rounded-xl bg-(--bg-card) border border-(--glass-border) text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-dim)">
                        {visibleDocs.length} {t('files.documents')}
                    </span>
                {/if}
            </div>
        </div>

        {#if showSkeleton}
            <div class="flex-1 min-h-0 flex gap-4" aria-busy="true" aria-label={t('common.loading')}>
                <aside class="w-60 shrink-0 flex flex-col gap-2 glass-card p-3 rounded-[16px]">
                    {#each Array(5) as _}
                        <Skeleton class="h-9 w-full" radius="10px" />
                    {/each}
                </aside>
                <section class="flex-1 min-w-0 glass-card rounded-[16px] p-4">
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {#each Array(8) as _}
                            <div class="rounded-[14px] border border-(--glass-border) p-3 flex flex-col gap-3">
                                <Skeleton class="h-24 w-full" radius="10px" />
                                <Skeleton variant="text" class="w-3/4" />
                                <Skeleton variant="text" class="w-1/2" />
                            </div>
                        {/each}
                    </div>
                </section>
            </div>
        {:else if $error && !hasData}
            <div class="flex flex-col items-center justify-center flex-1 text-(--text-dim) gap-3">
                <DynamicIcon name="m-alert" size={32} />
                <p class="text-[calc(14px*var(--text-scale))] font-bold">{$error}</p>
                <button
                    onclick={load}
                    class="px-4 py-2 rounded-xl bg-(--accent) text-white text-[calc(12px*var(--text-scale))] font-extrabold border-none cursor-pointer hover:opacity-90"
                >{t('files.retry')}</button>
            </div>
        {:else if visibleDocs.length === 0}
            <!-- Empty state: no documents yet (the 'others' folder always exists, so check docs) -->
            <div class="flex-1 flex flex-col items-center justify-center gap-4 text-center" transition:fly={{ y: 10, duration: 200 }}>
                <div class="w-16 h-16 rounded-3xl bg-(--accent-dim) text-(--accent) flex items-center justify-center shadow-sm">
                    <DynamicIcon name="m-file" size={30} />
                </div>
                <div class="flex flex-col gap-1.5">
                    <h2 class="text-[calc(18px*var(--text-scale))] font-extrabold text-(--text-main) m-0">{t('files.emptyTitle')}</h2>
                    <p class="text-[calc(13px*var(--text-scale))] text-(--text-dim) max-w-sm m-0">{t('files.emptyDesc')}</p>
                </div>
                <div class="flex items-center gap-3">
                    <Button
                        variant="primary"
                        size="md"
                        onclick={() => { showUploadModal = true; selectedFile = null; docNotes = ""; uploadError = ""; }}
                    >
                        <DynamicIcon name="plus" size={16} />
                        <span>{t('files.addDocument')}</span>
                    </Button>
                    <button
                        onclick={() => openPage("procurement")}
                        class="px-5 py-2.5 rounded-xl bg-(--bg-card) text-(--text-main) border border-(--glass-border) text-[calc(12px*var(--text-scale))] font-extrabold cursor-pointer hover:bg-white/10 transition-all"
                    >{t('files.goToProcurement')}</button>
                </div>
            </div>
        {:else}
            <div class="flex-1 min-h-0 flex gap-4">
                <!-- Sidebar: folders -->
                <aside class="w-60 shrink-0 flex flex-col gap-1.5 glass-card p-3 rounded-[16px] overflow-y-auto">
                    <button
                        class="folder-item"
                        class:active={selectedId === "all"}
                        onclick={() => (selectedId = "all")}
                    >
                        <span class="folder-icon"><DynamicIcon name="m-folder" size={16} /></span>
                        <span class="folder-name">{t('files.allDocuments')}</span>
                        <span class="folder-count">{visibleDocs.length}</span>
                    </button>
                    {#if $folders.length === 0}
                        <p class="text-[calc(12px*var(--text-scale))] font-bold text-(--text-dim) text-center py-6">{t('files.noFolders')}</p>
                    {:else}
                        {#each $folders as folder (folder.id)}
                            <button
                                class="folder-item"
                                class:active={selectedId === folder.id}
                                onclick={() => (selectedId = folder.id)}
                                title={folder.id === "others" ? t('files.others') : folder.name}
                            >
                                <span class="folder-icon"><DynamicIcon name="m-folder" size={16} /></span>
                                <span class="folder-name">{folder.id === "others" ? t('files.others') : folder.name}</span>
                                <span class="folder-count">{folder.docCount}</span>
                            </button>
                        {/each}
                    {/if}
                </aside>

                <!-- Main: documents -->
                <section class="flex-1 min-w-0 flex flex-col glass-card rounded-[16px] p-4">
                    {#if visibleDocs.length === 0}
                        <div class="flex flex-col items-center justify-center flex-1 py-12 text-center gap-3">
                            <div class="w-14 h-14 rounded-2xl bg-(--accent-dim) text-(--accent) flex items-center justify-center shadow-xs mb-1">
                                <DynamicIcon name="m-file" size={28} />
                            </div>
                            <span class="text-[calc(14px*var(--text-scale))] font-extrabold text-(--text-main)">{t('files.emptyFolder')}</span>
                            <span class="text-[calc(12px*var(--text-scale))] font-medium text-(--text-dim) max-w-xs">{t('files.uploadHint')}</span>
                            <Button
                                variant="secondary"
                                size="sm"
                                class="mt-2"
                                onclick={() => { showUploadModal = true; selectedFile = null; docNotes = ""; uploadError = ""; }}
                            >
                                <DynamicIcon name="plus" size={14} />
                                <span>{t('files.addDocument')}</span>
                            </Button>
                        </div>
                    {:else}
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                            {#each visibleDocs as doc (doc.id)}
                                <button
                                    class="doc-card glass-card perf-lazy-item"
                                    onclick={() => openDocument(doc)}
                                    transition:fly={{ y: 8, duration: 180 }}
                                >
                                    <div class="doc-icon">
                                        <DynamicIcon name="m-file" size={24} />
                                        <span class="doc-ext">{fileExt(docLabel(doc))}</span>
                                    </div>
                                    <div class="doc-info">
                                        <span class="doc-name">{docLabel(doc)}</span>
                                        <span class="doc-meta">
                                            {#if doc.fileSize}
                                                {(doc.fileSize / 1024).toFixed(1)} KB
                                            {/if}
                                            {#if doc.createdAt}
                                                · {new Date(doc.createdAt).toLocaleDateString(getLocaleTag())}
                                            {/if}
                                        </span>
                                        {#if doc.notes}
                                            <div class="doc-notes truncate" title={doc.notes}>
                                                💬 {doc.notes}
                                            </div>
                                        {/if}
                                    </div>
                                </button>
                            {/each}
                        </div>
                    {/if}
                </section>
            </div>
        {/if}
    </div>
{/if}

<!-- Add Document Modal -->
<Modal
    bind:open={showUploadModal}
    title={t('files.uploadModalTitle')}
    subtitle={t('files.uploadModalSubtitle')}
    onClose={() => { showUploadModal = false; }}
    maxWidth="520px"
>
    <div class="flex flex-col gap-4">
        {#if uploadError}
            <div class="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-[calc(12px*var(--text-scale))] font-bold flex items-center gap-2">
                <DynamicIcon name="alert-circle" size={16} />
                <span>{uploadError}</span>
            </div>
        {/if}

        <div class="flex flex-col gap-1.5">
            <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">
                {t('files.fileLabel')} *
            </span>
            <input
                bind:this={fileInputRef}
                type="file"
                class="absolute h-px w-px opacity-0 overflow-hidden"
                aria-hidden="true"
                tabindex="-1"
                onchange={handleFileSelected}
            />
            <div
                class="border-2 border-dashed border-[var(--glass-border)] hover:border-[var(--accent)] rounded-xl p-5 text-center transition-all cursor-pointer bg-[var(--bg-card)]/50 hover:bg-[var(--accent)]/5 flex flex-col items-center justify-center gap-2"
                role="button"
                tabindex="0"
                onclick={() => fileInputRef?.click()}
                onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef?.click(); } }}
            >
                <DynamicIcon name="upload" size={24} />
                {#if selectedFile}
                    <span class="text-[calc(13px*var(--text-scale))] font-bold text-[var(--accent)] truncate max-w-full">
                        {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                    </span>
                    <span class="text-[calc(11px*var(--text-scale))] text-[var(--text-dim)]">{t('files.clickToReplace')}</span>
                {:else}
                    <span class="text-[calc(13px*var(--text-scale))] font-bold text-[var(--text-main)]">
                        {t('files.selectFile')}
                    </span>
                    <span class="text-[calc(11px*var(--text-scale))] text-[var(--text-dim)]">
                        PDF, DOCX, XLSX, PNG, JPG (Maks. 50MB)
                    </span>
                {/if}
            </div>
        </div>

        <div class="flex flex-col gap-1.5">
            <Textarea
                label={t('files.notesLabel')}
                placeholder={t('files.notesPlaceholder')}
                value={docNotes}
                rows={3}
                disabled={isUploading}
                oninput={(e) => (docNotes = (e.target as HTMLTextAreaElement).value)}
            />
        </div>

        <div class="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-[var(--glass-border)]">
            <Button
                variant="secondary"
                size="md"
                disabled={isUploading}
                onclick={() => { showUploadModal = false; }}
            >
                {t('common.cancel') || t('common.cancel')}
            </Button>
            <Button
                variant="primary"
                size="md"
                disabled={isUploading || !selectedFile}
                onclick={handleSaveDocument}
            >
                {#if isUploading}
                    <DynamicIcon name="m-spin" size={16} />
                {:else}
                    <DynamicIcon name="upload" size={16} />
                {/if}
                <span>{t('files.uploadBtn')}</span>
            </Button>
        </div>
    </div>
</Modal>

<style>
    .folder-item {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 10px;
        border-radius: 10px;
        border: none;
        background: transparent;
        color: var(--text-main);
        cursor: pointer;
        text-align: left;
        transition: background 0.15s, color 0.15s;
    }
    .folder-item:hover { background: var(--bg-card); }
    .folder-item.active { background: var(--accent); color: #fff; }
    .folder-icon { display: flex; color: var(--text-dim); }
    .folder-item.active .folder-icon { color: #fff; }
    .folder-name { flex: 1; font-size: calc(12px*var(--text-scale)); font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .folder-count { font-size: calc(10px*var(--text-scale)); font-weight: 800; color: var(--text-dim); }
    .folder-item.active .folder-count { color: rgba(255,255,255,0.8); }

    .doc-card {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 14px;
        border-radius: 14px;
        border: 1px solid var(--glass-border);
        cursor: pointer;
        text-align: left;
        transition: transform 0.15s, box-shadow 0.15s;
    }
    .doc-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-elevation-md); }
    .doc-icon {
        position: relative;
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: var(--accent-dim);
        color: var(--accent);
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .doc-ext {
        position: absolute;
        bottom: 4px;
        right: 4px;
        font-size: calc(8px*var(--text-scale));
        font-weight: 900;
        background: var(--bg-window);
        padding: 1px 3px;
        border-radius: 4px;
        border: 1px solid var(--glass-border);
        color: var(--text-dim);
    }
    .doc-info { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .doc-name { font-size: calc(12px*var(--text-scale)); font-weight: 800; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .doc-meta { font-size: calc(10px*var(--text-scale)); font-weight: 600; color: var(--text-dim); }
    .doc-notes {
        font-size: calc(10.5px*var(--text-scale));
        font-weight: 600;
        color: var(--text-dim);
        background: var(--bg-card);
        padding: 3px 6px;
        border-radius: 6px;
        border: 1px solid var(--glass-border);
        margin-top: 2px;
    }
</style>

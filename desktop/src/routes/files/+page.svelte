<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { onMount } from "svelte";
    import { fade, fly } from "svelte/transition";
    import { DynamicIcon, Button, Modal, Textarea } from "$lib/components/atoms";
    import { animations } from "$lib/guidelines";
    import { t } from "$lib/utils/i18n";
    import { fetchProcurements } from "../../features/management/procurement/shared/services/procurement-repository.service";
    import { fetchDocuments, uploadDocument, type ProcurementDocumentResult } from "../../features/management/procurement/shared/services/document.service";
    import { getLocalPreference, saveLocalOnly } from "../../shared/utils/sync.util";
    import { projectsState, type ProjectFile } from "$lib/stores/projects.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import DocViewer from "../../features/content/doc-viewer/Index.svelte";

    interface Folder {
        id: string;
        name: string;
        docCount: number;
    }

    interface LocalDoc {
        id?: string;
        name: string;
        size?: string;
        type?: string;
        uploadedAt?: string;
        notes?: string;
        url?: string;
    }

    let folders = $state<Folder[]>([]);
    let docsByFolder = $state<Record<string, (ProcurementDocumentResult & { notes?: string })[]>>({});
    let selectedId = $state<string>("all");
    let loading = $state(true);
    let error = $state("");

    // Upload Modal State
    let showUploadModal = $state(false);
    let selectedFile = $state<File | null>(null);
    let docNotes = $state<string>("");
    let isUploading = $state(false);
    let uploadError = $state("");
    let fileInputRef = $state<HTMLInputElement | null>(null);

    // Active Preview File (using existing DocViewer)
    let activePreviewFile = $state<ProjectFile | null>(null);
    let activePreviewFolderId = $state<string>("");

    const visibleDocs = $derived(
        selectedId === "all"
            ? Object.values(docsByFolder).flat()
            : docsByFolder[selectedId] ?? []
    );

    // Guard against hanging network calls: if the backend is unreachable but
    // the connection does not fail fast, the page would otherwise spin on the
    // loading state forever. Time out and fall back to local data instead.
    function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            const t = setTimeout(() => reject(new Error(`Timed out waiting for ${label}`)), ms);
            p.then((v) => { clearTimeout(t); resolve(v); })
             .catch((e) => { clearTimeout(t); reject(e); });
        });
    }

    async function load() {
        loading = true;
        error = "";
        try {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            const procs = await withTimeout(
                fetchProcurements(serverUrl),
                10000,
                "fetchProcurements",
            ).catch(() => []);

            const folderMap: Record<string, (ProcurementDocumentResult & { notes?: string })[]> = {};
            const initialFolders: Folder[] = procs.map((p) => ({ id: p.id, name: p.name, docCount: 0 }));

            // Fetch documents per procurement in parallel, each with its own
            // timeout, so one slow folder can never stall the whole page.
            const docResults = await Promise.all(
                procs.map(async (p) => {
                    if (!serverUrl) return [p.id, []] as const;
                    const docs = await withTimeout(
                        fetchDocuments(serverUrl, p.id),
                        8000,
                        `fetchDocuments_${p.id}`,
                    ).catch(() => [] as ProcurementDocumentResult[]);
                    return [p.id, docs] as const;
                }),
            );
            for (const [id, docs] of docResults) {
                folderMap[id as string] = docs as ProcurementDocumentResult[];
            }

            // Offline / Local documents merge
            for (const p of procs) {
                const localFiles = await loadLocalDocs(p.id);
                if (localFiles.length > 0) {
                    folderMap[p.id] = mergeDocs(folderMap[p.id] || [], localFiles);
                }
            }

            // Load standalone / Others documents
            const othersDocs = await loadLocalDocs("others");
            folderMap["others"] = othersDocs;

            initialFolders.push({
                id: "others",
                name: "others",
                docCount: othersDocs.length,
            });

            docsByFolder = folderMap;

            // Update counts
            folders = initialFolders.map((f) => ({
                id: f.id,
                name: f.id === "others" ? t('files.others') : f.name,
                docCount: (folderMap[f.id] || []).length,
            }));
        } catch (err: any) {
            error = err?.message || "Gagal memuat dokumen.";
        } finally {
            loading = false;
        }
    }

    async function loadLocalDocs(procurementId: string): Promise<(ProcurementDocumentResult & { notes?: string })[]> {
        // Prefer in-memory project files (already loaded by detail page)
        const matched = projectsState.projects.find((p) => p.id === procurementId);
        const memoryFiles: LocalDoc[] = (matched?.files || []).map((f) => ({
            id: undefined,
            name: f.name,
            size: f.size,
            type: f.type,
            uploadedAt: f.uploadedAt,
            notes: (f as any).notes,
            url: f.url,
        }));

        // Also try persisted local preference
        let stored: LocalDoc[] = [];
        try {
            const raw = await getLocalPreference(`docs_${procurementId}`);
            if (raw) stored = JSON.parse(raw);
        } catch {
            stored = [];
        }

        const combined: LocalDoc[] = [...memoryFiles, ...stored];
        const seen = new Set<string>();
        return combined
            .filter((f) => {
                const key = f.name || f.id || "file";
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            })
            .map((f) => ({
                id: f.id || f.name || `local-${f.name}`,
                procurementId,
                url: f.url || "",
                documentName: f.name,
                fileSize: f.size ? parseSizeToBytes(f.size) : undefined,
                notes: f.notes,
                createdAt: f.uploadedAt,
            }));
    }

    function parseSizeToBytes(size: string): number | undefined {
        const m = size.trim().match(/^([\d.]+)\s*([A-Za-z]+)$/);
        if (!m) return undefined;
        const val = parseFloat(m[1]);
        const unit = m[2].toLowerCase();
        if (unit.includes("mb")) return val * 1024 * 1024;
        if (unit.includes("kb")) return val * 1024;
        if (unit.includes("gb")) return val * 1024 * 1024 * 1024;
        return val;
    }

    function mergeDocs(
        remote: ProcurementDocumentResult[],
        local: (ProcurementDocumentResult & { notes?: string })[],
    ): (ProcurementDocumentResult & { notes?: string })[] {
        const byName = new Map(remote.map((d) => [docLabel(d), d]));
        for (const l of local) {
            const name = docLabel(l);
            if (!byName.has(name)) byName.set(name, l);
        }
        return Array.from(byName.values());
    }

    function openDocument(doc: ProcurementDocumentResult & { notes?: string }) {
        const fileName = docLabel(doc);
        const ext = fileExt(fileName);

        // Open in the existing DocViewer feature view
        activePreviewFile = {
            name: fileName,
            size: doc.fileSize ? `${(doc.fileSize / 1024).toFixed(1)} KB` : undefined,
            type: ext,
            uploadedAt: doc.createdAt ? new Date(doc.createdAt).toLocaleDateString("id-ID") : undefined,
            url: doc.url || undefined,
            content: doc.url || undefined,
            ocrText: doc.notes || undefined,
        };
        activePreviewFolderId = doc.procurementId || "others";
    }

    function closePreview() {
        activePreviewFile = null;
        activePreviewFolderId = "";
    }

    function docLabel(doc: ProcurementDocumentResult): string {
        return doc.documentName || (doc.url ? doc.url.split("/").pop() : "") || "Document";
    }

    function fileExt(name: string): string {
        const parts = name.split(".");
        return parts.length > 1 ? parts.pop()!.toUpperCase() : "DOC";
    }

    function isImageFile(name: string, url?: string): boolean {
        const ext = fileExt(name).toLowerCase();
        return ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(ext) || (url?.startsWith("data:image/") ?? false);
    }

    function handleFileSelected(e: Event) {
        const target = e.target as HTMLInputElement;
        if (target.files && target.files.length > 0) {
            selectedFile = target.files[0];
            uploadError = "";
        }
    }

    function fileToBase64(file: File): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    async function handleSaveDocument() {
        if (!selectedFile) {
            uploadError = "Silakan pilih berkas dokumen terlebih dahulu.";
            return;
        }

        isUploading = true;
        uploadError = "";

        try {
            // Read file data as base64 data URL so it can be previewed/downloaded offline anytime
            let dataUrl = "";
            try {
                dataUrl = await fileToBase64(selectedFile);
            } catch (e) {
                dataUrl = "";
            }

            // Always persist to "others" folder
            const targetFolderId = "others";
            const existingRaw = await getLocalPreference(`docs_${targetFolderId}`);
            let storedList: LocalDoc[] = [];
            if (existingRaw) {
                try {
                    storedList = JSON.parse(existingRaw);
                } catch {
                    storedList = [];
                }
            }

            const newDoc: LocalDoc = {
                id: `doc-${Date.now()}`,
                name: selectedFile.name,
                size: `${(selectedFile.size / 1024).toFixed(1)} KB`,
                type: fileExt(selectedFile.name),
                uploadedAt: new Date().toISOString(),
                notes: docNotes.trim() || undefined,
                url: dataUrl,
            };

            storedList.unshift(newDoc);
            await saveLocalOnly(`docs_${targetFolderId}`, JSON.stringify(storedList));

            // Reset modal state
            showUploadModal = false;
            selectedFile = null;
            docNotes = "";

            // Reload documents
            await load();
        } catch (err: any) {
            uploadError = err?.message || "Gagal mengunggah dokumen.";
        } finally {
            isUploading = false;
        }
    }

    function downloadDoc(doc: ProcurementDocumentResult) {
        if (!doc.url) return;
        const a = document.createElement("a");
        a.href = doc.url;
        a.download = docLabel(doc);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    onMount(load);
</script>

{#if activePreviewFile}
    <div class="flex flex-col w-full h-full overflow-hidden" in:fade={{ duration: 150 }}>
        <DocViewer
            file={activePreviewFile}
            projectId={activePreviewFolderId}
            onBack={closePreview}
        />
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
                <span class="px-3 py-1.5 rounded-xl bg-(--bg-card) border border-(--glass-border) text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-dim)">
                    {visibleDocs.length} {t('files.documents')}
                </span>
            </div>
        </div>

        {#if loading}
            <div class="flex flex-col items-center justify-center flex-1 text-(--text-dim) gap-3">
                <div class={animations.pageSpinner}>
                    <DynamicIcon name="m-spin" size={20} />
                </div>
                <span class="text-[calc(12px*var(--text-scale))] font-semibold">{t('common.loading')}</span>
            </div>
        {:else if error}
            <div class="flex flex-col items-center justify-center flex-1 text-(--text-dim) gap-3">
                <DynamicIcon name="m-alert" size={32} />
                <p class="text-[calc(14px*var(--text-scale))] font-bold">{error}</p>
                <button
                    onclick={load}
                    class="px-4 py-2 rounded-xl bg-(--accent) text-white text-[calc(12px*var(--text-scale))] font-extrabold border-none cursor-pointer hover:opacity-90"
                >{t('files.retry')}</button>
            </div>
        {:else if folders.length === 0 && visibleDocs.length === 0}
            <!-- Empty state: no procurements and no documents yet -->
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
                        onclick={() => tabsState.openTab("procurement", "Procurement", "/procurement", "tag")}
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
                    {#if folders.length === 0}
                        <p class="text-[calc(12px*var(--text-scale))] font-bold text-(--text-dim) text-center py-6">{t('files.noFolders')}</p>
                    {:else}
                        {#each folders as folder (folder.id)}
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
                            <span class="text-[calc(12px*var(--text-scale))] font-medium text-(--text-dim) max-w-xs">Unggah berkas atau dokumen baru untuk melihatnya di folder ini.</span>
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
                                    class="doc-card glass-card"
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
                                                · {new Date(doc.createdAt).toLocaleDateString("id-ID")}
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
                hidden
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
                    <span class="text-[calc(11px*var(--text-scale))] text-[var(--text-dim)]">Klik untuk mengganti berkas</span>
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
                {t('common.cancel') || 'Batal'}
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

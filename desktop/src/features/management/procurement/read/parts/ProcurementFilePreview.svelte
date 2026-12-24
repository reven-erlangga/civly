<script lang="ts">
    import { fade } from "svelte/transition";
    import { onDestroy } from "svelte";
import { Delete } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import { projectsState, type ProjectFile } from "$lib/stores/projects/projects.svelte";
    import { tabsState } from "$lib/stores/tabs/tabs.svelte";
    import { openPage } from "$lib/navigation/open-page";
    import { highlightState } from "$lib/stores/highlight/highlight.svelte";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { resolveServerUrl } from "@shared/utils/server-url.util";
    import { fileLockState, getUnlockedFile, forgetUnlockedFile, isFileLocked, unlockFileAction } from "$lib/stores/file-lock/file-lock.store";
    import { isValidPin } from "$lib/utils/crypto.util";
    import { Modal } from "$lib/components/atoms";
    import DocViewer from "../../../../content/doc-viewer/Index.svelte";
    import { fetchDocuments } from "../../shared/services/document.service";
    import type { ProcurementDocumentResult } from "../../shared/services/document.service";

    let { tab } = $props<{ tab: { path: string } }>();

    const params = $derived(new URLSearchParams(tab.path.includes("?") ? tab.path.split("?")[1] : ""));
    const projectId = $derived(params.get("id"));
    const fileName = $derived(params.get("previewFile"));
    const project = $derived(projectsState.projects.find((p) => p.id === projectId));

    // Remote (backend-synced) documents are resolved by name from the backend.
    let remoteFiles = $state<ProjectFile[]>([]);

    $effect(() => {
        if (!projectId || !fileName || !uiState.isBackendConnected) return;
        const srv = resolveServerUrl();
        fetchDocuments(srv, projectId).then((docs: ProcurementDocumentResult[]) => {
            remoteFiles = docs.map((d: ProcurementDocumentResult) => ({
                name: d.documentName || d.url.split('/').pop() || "Document",
                size: d.fileSize ? `${(d.fileSize / (1024 * 1024)).toFixed(1)} MB` : "",
                type: (d.documentName || d.url).split('.').pop()?.toUpperCase() || "DOC",
                uploadedAt: d.createdAt ? d.createdAt.split('T')[0] : "",
                url: d.url,
            }));
        }).catch(() => {});
    });

    const file = $derived(
        (project?.files.find((f) => f.name === fileName)) ||
        remoteFiles.find((f) => f.name === fileName) ||
        null
    );

    // If the file was already unlocked this session, render its plaintext copy.
    const unlockedCopy = $derived(
      file && projectId && fileName ? getUnlockedFile(projectId, fileName) : null
    );
    const displayFile = $derived<ProjectFile | null>(unlockedCopy ?? file ?? null);

    function goBack() {
        // Capture the id BEFORE navigating: `tab` is a reactive prop, so after
        // `openPage` it points at the newly activated tab and closing it would
        // remove the wrong tab (and leave the preview open).
        const previewTabId = tab.id;
        if (projectId) openPage("procurement", { tabId: `procurement-${projectId}`, path: `/procurement?id=${projectId}` });
        else openPage("procurement");
        tabsState.closeTab(previewTabId);
    }

    let activeFileHighlights = $derived(
        project && file ? highlightState.highlights.filter(h => h.projectId === project.id && h.fileName === file.name) : []
    );

    // Closing the preview tab must end the unlock session: the next preview
    // asks for the PIN again instead of silently reusing the cached plaintext.
    onDestroy(() => {
        if (projectId && fileName) forgetUnlockedFile(projectId, fileName);
    });

    // ---- PIN Check for encrypted file ---- //
    let showPinPrompt = $state(false);
    let pinEntry = $state("");
    let pinError = $state("");
    let decrypting = $state(false);

    $effect(() => {
        if (file && project && projectId) {
            const isLocked = isFileLocked(file);
            const alreadyUnlocked = getUnlockedFile(projectId, file.name);
            if (isLocked && !alreadyUnlocked && !unlockedCopy) {
                showPinPrompt = true;
            }
        }
    });

    function handlePinKeydown(e: KeyboardEvent) {
        if (!showPinPrompt) return;
        if (e.key >= "0" && e.key <= "9") {
            e.preventDefault();
            if (pinEntry.length < 6) {
                pinEntry += e.key;
                pinError = "";
            }
        } else if (e.key === "Backspace") {
            e.preventDefault();
            pinEntry = pinEntry.slice(0, -1);
            pinError = "";
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (pinEntry.length === 6 && !decrypting) {
                verifyPin();
            }
        }
    }

    async function verifyPin() {
        if (!project || !file || !projectId) return;
        const pin = pinEntry.trim();
        if (!isValidPin(pin)) { pinError = t('procurement.pinMust6'); pinEntry = ""; return; }
        decrypting = true;
        pinError = "";
        try {
            // Decrypt with the PIN; throws on wrong PIN (GCM auth failure).
            await unlockFileAction(projectId, file, pin);
            showPinPrompt = false;
            pinEntry = "";
        } catch (e) {
            pinError = "PIN salah. Tidak dapat membuka berkas.";
            pinEntry = "";
        } finally {
            decrypting = false;
        }
    }
</script>

<svelte:window onkeydown={handlePinKeydown} />

{#if displayFile && project}
    <div class="flex flex-col w-full h-full overflow-hidden" in:fade={{ duration: 150 }}>
        <!-- DocViewer: keyed per file so no state leaks between preview tabs -->
        {#key fileName}
            <DocViewer file={displayFile} projectId={projectId ?? ""} highlights={activeFileHighlights} onBack={goBack} />
        {/key}
    </div>

    <!-- PIN Prompt Modal -->
    <Modal
        bind:open={showPinPrompt}
        title={t('procurement.pinTitle')}
        maxWidth="340px"
        onClose={() => { showPinPrompt = false; pinEntry = ""; pinError = ""; }}
    >
        {#snippet children()}
            <div class="flex flex-col items-center gap-4">
                <div class="flex gap-3">
                    {#each Array(6) as _, i}
                        <div class="w-[14px] h-[14px] rounded-full border-2 border-(--glass-border)" class:bg-(--accent)!={pinEntry[i]} class:border-(--accent)!={pinEntry[i]}></div>
                    {/each}
                </div>
                {#if pinError}<p class="text-[calc(12px*var(--text-scale))] font-bold text-(--color-danger) m-0">{pinError}</p>{/if}
                <div class="grid grid-cols-3 gap-2.5 w-full">
                    {#each ["1","2","3","4","5","6","7","8","9"] as d}
                        <button onclick={() => { if (pinEntry.length < 6) pinEntry += d; pinError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[calc(18px*var(--text-scale))] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">{d}</button>
                    {/each}
                    <button onclick={() => pinEntry = pinEntry.slice(0, -1)} aria-label={t('common.delete')} title={t('common.delete')} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-dim) font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors flex items-center justify-center">
                        <Delete size={16} stroke-width={2.5} />
                    </button>
                    <button onclick={() => { if (pinEntry.length < 6) pinEntry += "0"; pinError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[calc(18px*var(--text-scale))] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">0</button>
                    <button onclick={verifyPin} disabled={pinEntry.length !== 6 || decrypting} class="p-3 rounded-[12px] border-none bg-(--accent) text-white text-[calc(14px*var(--text-scale))] font-extrabold cursor-pointer disabled:opacity-30 hover:opacity-90 transition-opacity">{decrypting ? "..." : t('procurement.pinOpen')}</button>
                </div>
            </div>
        {/snippet}
    </Modal>
{:else if project && fileName}
    <div class="flex items-center justify-center h-full text-(--text-dim) font-bold text-[calc(14px*var(--text-scale))]">{t('procurement.fileNotFound')}</div>
{/if}

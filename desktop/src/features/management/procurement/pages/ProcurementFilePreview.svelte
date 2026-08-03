<script lang="ts">
    import { fade } from "svelte/transition";
import { X } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import { projectsState, type ProjectFile } from "$lib/stores/projects.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { highlightStore } from "$lib/stores/highlightStore.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import { fileLockState, getUnlockedFile, isFileLocked, unlockFileAction } from "$lib/stores/file-lock.stores";
    import { isValidPin } from "$lib/utils/crypto.util";
    import DocViewer from "../../../content/doc-viewer/Index.svelte";

    let { tab } = $props<{ tab: { path: string } }>();

    const params = $derived(new URLSearchParams(tab.path.includes("?") ? tab.path.split("?")[1] : ""));
    const projectId = $derived(params.get("id"));
    const fileName = $derived(params.get("previewFile"));
    const project = $derived(projectsState.projects.find((p) => p.id === projectId));
    const file = $derived(project?.files.find((f) => f.name === fileName));

    // If the file was already unlocked this session, render its plaintext copy.
    const unlockedCopy = $derived(
      file && projectId && fileName ? getUnlockedFile(projectId, fileName) : null
    );
    const displayFile = $derived<ProjectFile | null>(unlockedCopy ?? file ?? null);

    function goBack() {
        if (projectId) tabsState.openTab(`project-${projectId}`, "Project", `/projects?id=${projectId}`, "m-project");
        else tabsState.openTab("projects", "Projects", "/projects", "m-project");
        tabsState.closeTab(tab.id);
    }

    let activeFileHighlights = $derived(
        project && file ? highlightStore.highlights.filter(h => h.projectId === project.id && h.fileName === file.name) : []
    );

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

    async function verifyPin() {
        if (!project || !file || !projectId) return;
        const pin = pinEntry.trim();
        if (!isValidPin(pin)) { pinError = "PIN harus 6 digit."; return; }
        decrypting = true;
        pinError = "";
        try {
            // Decrypt with the PIN; throws on wrong PIN (GCM auth failure).
            await unlockFileAction(projectId, file, pin);
            showPinPrompt = false;
            pinEntry = "";
        } catch (e) {
            pinError = "PIN salah. Tidak dapat membuka berkas.";
        } finally {
            decrypting = false;
        }
    }
</script>

{#if displayFile && project}
    <div class="flex flex-col w-full h-full overflow-hidden" in:fade={{ duration: 150 }}>
        <!-- DocViewer -->
        <DocViewer file={displayFile} projectId={projectId ?? ""} highlights={activeFileHighlights} onBack={goBack} />
    </div>

    <!-- PIN Prompt Modal -->
    {#if showPinPrompt}
        <div class="fixed inset-0 z-[1000000] flex items-center justify-center bg-black/50" onclick={() => showPinPrompt = false} role="presentation">
            <div class="glass-card p-6 rounded-[20px] flex flex-col items-center gap-5 min-w-[300px]" onclick={(e) => e.stopPropagation()} role="presentation">
                <h3 class="text-[16px] font-black text-(--text-main) m-0">{t('procurement.pinTitle')}</h3>
                <div class="flex gap-3">
                    {#each Array(6) as _, i}
                        <div class="w-[14px] h-[14px] rounded-full border-2 border-(--glass-border)" class:bg-(--accent)!={pinEntry[i]} class:border-(--accent)!={pinEntry[i]}></div>
                    {/each}
                </div>
                {#if pinError}<p class="text-[12px] font-bold text-[#ff3b30] m-0">{pinError}</p>{/if}
                <div class="grid grid-cols-3 gap-2.5 w-full">
                    {#each ["1","2","3","4","5","6","7","8","9"] as d}
                        <button onclick={() => { if (pinEntry.length < 6) pinEntry += d; pinError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[18px] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">{d}</button>
                    {/each}
                    <button onclick={() => pinEntry = pinEntry.slice(0, -1)} aria-label="Hapus angka" title="Hapus" class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-dim) text-[14px] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">
                        <X size={16} stroke-width={2.5} />
                    </button>
                    <button onclick={() => { if (pinEntry.length < 6) pinEntry += "0"; pinError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[18px] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">0</button>
                    <button onclick={verifyPin} disabled={pinEntry.length !== 6 || decrypting} class="p-3 rounded-[12px] border-none bg-(--accent) text-white text-[14px] font-extrabold cursor-pointer disabled:opacity-30 hover:opacity-90 transition-opacity">{decrypting ? "..." : t('procurement.pinOpen')}</button>
                </div>
            </div>
        </div>
    {/if}
{:else if project && fileName}
    <div class="flex items-center justify-center h-full text-(--text-dim) font-bold text-[14px]">{t('procurement.fileNotFound')}</div>
{/if}

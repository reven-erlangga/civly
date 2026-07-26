<script lang="ts">
    import { fade } from "svelte/transition";
    import { projectsState, type ProjectFile } from "$lib/stores/projects.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { highlightStore } from "$lib/stores/highlightStore.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import DocViewer from "../../doc-viewer/Index.svelte";

    let { tab } = $props<{ tab: { path: string } }>();

    const params = $derived(new URLSearchParams(tab.path.includes("?") ? tab.path.split("?")[1] : ""));
    const projectId = $derived(params.get("id"));
    const fileName = $derived(params.get("previewFile"));
    const project = $derived(projectsState.projects.find((p) => p.id === projectId));
    const file = $derived(project?.files.find((f) => f.name === fileName));

    function goBack() {
        if (projectId) tabsState.openTab(`project-${projectId}`, "Project", `/projects?id=${projectId}`, "m-project");
        else tabsState.openTab("projects", "Projects", "/projects", "m-project");
        tabsState.closeTab(tab.id);
    }

    let activeFileHighlights = $derived(
        project && file ? highlightStore.highlights.filter(h => h.projectId === project.id && h.fileName === file.name) : []
    );

    // ---- PIN Check for file ---- //
    let showPinPrompt = $state(false);
    let pinEntry = $state("");
    let pinError = $state("");

    $effect(() => {
        if (file && project) {
            const key = `${project.id}::${file.name}`;
            const isPinned = uiState.filePinEnabled && uiState.isFilePinned(key);
            if (isPinned) {
                showPinPrompt = true;
            }
        }
    });

    async function verifyPin() {
        if (!project || !file) return;
        const pin = pinEntry.trim();
        if (!/^\d{4}$/.test(pin)) { pinError = "PIN harus 4 digit."; return; }
        const key = `${project.id}::${file.name}`;
        const hash = uiState.getFilePinHash(key);
        if (!hash) { pinError = "Tidak ada PIN."; return; }
        try {
            const data = new TextEncoder().encode(pin);
            const h = await crypto.subtle.digest("SHA-256", data);
            const hex = Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, "0")).join("");
            if (hex !== hash) { pinError = "PIN salah."; return; }
            showPinPrompt = false;
        } catch (e) { pinError = String(e); }
    }
</script>

{#if file && project}
    <div class="flex flex-col w-full h-full overflow-hidden" in:fade={{ duration: 150 }}>
        <!-- DocViewer -->
        <DocViewer {file} projectId={projectId ?? ""} highlights={activeFileHighlights} onBack={goBack} />
    </div>

    <!-- PIN Prompt Modal -->
    {#if showPinPrompt}
        <div class="fixed inset-0 z-[1000000] flex items-center justify-center bg-black/50" onclick={() => showPinPrompt = false} role="presentation">
            <div class="glass-card p-6 rounded-[20px] flex flex-col items-center gap-5 min-w-[300px]" onclick={(e) => e.stopPropagation()} role="presentation">
                <h3 class="text-[16px] font-black text-(--text-main) m-0">Masukkan PIN File</h3>
                <div class="flex gap-3">
                    {#each Array(4) as _, i}
                        <div class="w-[14px] h-[14px] rounded-full border-2 border-(--glass-border)" class:bg-(--accent)!={pinEntry[i]} class:border-(--accent)!={pinEntry[i]}></div>
                    {/each}
                </div>
                {#if pinError}<p class="text-[12px] font-bold text-[#ff3b30] m-0">{pinError}</p>{/if}
                <div class="grid grid-cols-3 gap-2.5 w-full">
                    {#each ["1","2","3","4","5","6","7","8","9"] as d}
                        <button onclick={() => { if (pinEntry.length < 4) pinEntry += d; pinError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[18px] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">{d}</button>
                    {/each}
                    <button onclick={() => pinEntry = pinEntry.slice(0, -1)} aria-label="Hapus angka" title="Hapus" class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-dim) text-[14px] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                    <button onclick={() => { if (pinEntry.length < 4) pinEntry += "0"; pinError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[18px] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">0</button>
                    <button onclick={verifyPin} disabled={pinEntry.length !== 4} class="p-3 rounded-[12px] border-none bg-(--accent) text-white text-[14px] font-extrabold cursor-pointer disabled:opacity-30 hover:opacity-90 transition-opacity">Buka</button>
                </div>
            </div>
        </div>
    {/if}
{:else if project && fileName}
    <div class="flex items-center justify-center h-full text-(--text-dim) font-bold text-[14px]">File tidak ditemukan.</div>
{/if}

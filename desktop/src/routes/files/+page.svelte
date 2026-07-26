<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade, scale } from "svelte/transition";
    import { onMount } from "svelte";
    
    interface FileItem {
        id: string;
        name: string;
        type: string;
        x: number;
        y: number;
        icon: string;
    }

    let files = $state<FileItem[]>([
        { id: "F-1", name: "DED_Jembatan_Sekampung.dwg", type: "CAD Drawing", x: 60, y: 80, icon: "📐" },
        { id: "F-2", name: "RAB_Semen_Pondasi.xlsx", type: "Bill of Quantities", x: 240, y: 120, icon: "📊" },
        { id: "F-3", name: "SPK_Wijaya_Karya_Signed.pdf", type: "Contract Agreement", x: 120, y: 300, icon: "📜" },
        { id: "F-4", name: "Dokumentasi_Borepile_Pondasi.zip", type: "Site Photos", x: 420, y: 220, icon: "📦" },
        { id: "F-5", name: "Izin_AMDAL_Lingkungan.pdf", type: "Gov Permit", x: 350, y: 380, icon: "🏛" },
        { id: "F-6", name: "Spesifikasi_Teknis_Baja_A36.pdf", type: "Tech Spec", x: 580, y: 140, icon: "🔩" }
    ]);

    let activeFileId = $state<string | null>(null);
    let offset = { x: 0, y: 0 };
    let initialViewportPos = { x: 0, y: 0 }; // Viewport relative start pos
    
    let lastX = 0;
    let lastDir = 0;
    let shakeCount = 0;
    let lastShakeTime = 0;

    function onMouseDown(e: MouseEvent, file: FileItem) {
        e.preventDefault();
        activeFileId = file.id;
        
        // CAPTURE VIEWPORT COORDINATES OF THE CARD
        const target = e.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();
        initialViewportPos = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
        };

        offset = {
            x: e.clientX - file.x,
            y: e.clientY - file.y
        };
        
        lastX = e.clientX;
        lastDir = 0;
        shakeCount = 0;
        lastShakeTime = Date.now();

        const index = files.findIndex(f => f.id === file.id);
        const item = files.splice(index, 1)[0];
        files.push(item);
    }

    function onMouseMove(e: MouseEvent) {
        if (activeFileId !== null) {
            const file = files.find(f => f.id === activeFileId);
            if (file) {
                file.x = e.clientX - offset.x;
                file.y = e.clientY - offset.y;
                
                uiState.updateDrag(e.clientX, e.clientY);

                const currentX = e.clientX;
                const currentDir = currentX > lastX ? 1 : -1;
                const now = Date.now();

                if (currentDir !== lastDir && Math.abs(currentX - lastX) > 4) {
                    if (now - lastShakeTime < 250) {
                        shakeCount++;
                    } else {
                        shakeCount = 1;
                    }
                    lastDir = currentDir;
                    lastShakeTime = now;
                }

                if (shakeCount >= 3 && !uiState.isDragging) {
                    // START GLOBAL DRAG WITH ACCURATE VIEWPORT ORIGIN
                    uiState.startDrag(
                        file, 
                        e.clientX, 
                        e.clientY, 
                        initialViewportPos.x, 
                        initialViewportPos.y
                    );
                }
                lastX = currentX;
            }
        }
    }

    function handleGlobalMouseUp(e: MouseEvent) {
        if (activeFileId !== null) {
            const winH = window.innerHeight;
            const winW = window.innerWidth;
            
            if (uiState.isDragging && e.clientY > winH - 220 && Math.abs(e.clientX - winW/2) < 300) {
                const file = files.find(f => f.id === activeFileId);
                if (file) {
                    uiState.stageItems([file]);
                }
            }
            
            // ALWAYS TRIGGER RETURN ANIMATION
            uiState.endDrag(true);
            activeFileId = null;
            shakeCount = 0;
        }
    }

    onMount(() => {
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', handleGlobalMouseUp);
        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', handleGlobalMouseUp);
        };
    });
</script>

<div class="files-canvas" role="presentation" in:fade>
    <div class="canvas-header">
        <div class="title-wrap">
            <h1>Project Document Vault</h1>
            <p>Goyangkan berkas secara horizontal untuk mengaktifkan Staging Area (Share/Archive).</p>
        </div>
        <div class="stats">
            <span class="stat"><strong>{files.length}</strong> Berkas Konstruksi</span>
        </div>
    </div>

    <div class="canvas-body">
        {#each files as file (file.id)}
            <div 
                class="file-card glass-card" 
                style="left: {file.x}px; top: {file.y}px;"
                class:is-active={activeFileId === file.id}
                class:is-floating={uiState.isDragging && uiState.dragItem?.id === file.id}
                onmousedown={(e) => onMouseDown(e, file)}
                role="presentation"
                transition:scale={{ duration: 200 }}
            >
                <div class="file-icon">{file.icon}</div>
                <div class="file-info">
                    <span class="name">{file.name}</span>
                    <span class="type">{file.type}</span>
                </div>
            </div>
        {/each}
    </div>
</div>

<style>
    .files-canvas {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        gap: 32px;
        position: relative;
        overflow: hidden;
        user-select: none !important;
    }

    .canvas-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
    }

    h1 { font-size: 24px; font-weight: 900; color: var(--text-main); letter-spacing: -0.02em; }
    p { color: var(--text-dim); font-size: 13px; }

    .stats { display: flex; gap: 20px; font-size: 13px; color: var(--text-dim); background: var(--bg-card); padding: 8px 16px; border-radius: 12px; }

    .canvas-body {
        flex: 1;
        position: relative;
        background-image: radial-gradient(circle, var(--glass-border) 1.5px, transparent 1.5px);
        background-size: 32px 32px;
        border: 1.5px solid var(--glass-border);
        border-radius: 24px;
        overflow: hidden;
        background-color: var(--bg-app);
    }

    .file-card {
        position: absolute;
        width: 180px;
        padding: 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        cursor: grab;
        text-align: center;
        transition: box-shadow 0.2s, background 0.2s;
        border: 1px solid var(--glass-border);
        background: var(--bg-window);
        border-radius: 18px;
        z-index: 50;
    }

    :global([data-theme="light"]) .file-card {
        background: #ffffff;
        box-shadow: 0 10px 30px rgba(0,0,0,0.05);
    }

    .file-card.is-active { 
        cursor: grabbing; 
        box-shadow: 0 30px 70px rgba(0,0,0,0.3); 
        transform: scale(1.05); 
        z-index: 10000;
    }

    .file-card.is-floating {
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
    }

    .file-icon {
        font-size: 44px;
        background: var(--bg-card);
        width: 72px;
        height: 72px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 20px;
    }

    :global([data-theme="light"]) .file-icon {
        background: rgba(0,0,0,0.03);
    }

    .file-info { display: flex; flex-direction: column; gap: 4px; }
    .name { font-size: 14px; font-weight: 800; color: var(--text-main); word-break: break-all; }
    .type { font-size: 10px; font-weight: 850; text-transform: uppercase; color: var(--text-dim); }
</style>

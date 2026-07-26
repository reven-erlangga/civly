<script lang="ts">
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { contextMenuState } from "../../../features/context-menu/stores/context-menu.store.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade } from "svelte/transition";
    import { tick } from "svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { Pin, X } from "@lucide/svelte";

    const tabRefs = new Map<string, HTMLElement>();

    let draggedIndex = $state<number | null>(null);
    let hoverIndex = $state<number | null>(null);

    function handleDragStart(e: DragEvent, index: number) {
        draggedIndex = index;
        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", index.toString());
        }
    }

    function handleDragOver(e: DragEvent, index: number) {
        e.preventDefault();
    }

    function handleDragEnter(e: DragEvent, index: number) {
        e.preventDefault();
        hoverIndex = index;
    }

    function handleDragEnd() {
        draggedIndex = null;
        hoverIndex = null;
    }

    function handleDrop(e: DragEvent, targetIndex: number) {
        e.preventDefault();
        if (draggedIndex !== null && draggedIndex !== targetIndex) {
            tabsState.moveTab(draggedIndex, targetIndex);
        }
        draggedIndex = null;
        hoverIndex = null;
    }

    function registerTab(node: HTMLElement, params: { id: string }) {
        tabRefs.set(params.id, node);
        return {
            destroy() {
                if (tabRefs.get(params.id) === node) tabRefs.delete(params.id);
            }
        };
    }

    $effect(() => {
        const activeId = tabsState.activeTabId;
        const tabCount = tabsState.tabs.length;
        void tabCount;

        void (async () => {
            await tick();
            const node = tabRefs.get(activeId);
            node?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        })();
    });

    function handleMiddleClick(id: string, event: MouseEvent) {
        if (event.button === 1) { // Middle click
            tabsState.closeTab(id);
        }
    }

    function showTabMenu(e: MouseEvent, tab: any) {
        contextMenuState.show(e, tab, [
            { 
                label: tab.pinned ? 'Unpin Tab' : 'Pin Tab', 
                icon: Pin,
                action: () => tabsState.togglePin(tab.id)
            },
            { label: 'divider' },
            { 
                label: 'Close Tab', 
                icon: X,
                action: () => tabsState.closeTab(tab.id)
            }
        ]);
    }
</script>

<div class="tab-strip" class:overlay-top={uiState.blockingOverlayActive}>
    <div class="tabs-scroll-area">
        {#each tabsState.tabs as tab, index (tab.id)}
            <div 
                class="tab-item" 
                use:registerTab={{ id: tab.id }}
                class:active={tabsState.activeTabId === tab.id}
                class:pinned={tab.pinned}
                class:dragging={draggedIndex === index}
                class:drag-over={hoverIndex === index && draggedIndex !== index}
                draggable="true"
                ondragstart={(e) => handleDragStart(e, index)}
                ondragover={(e) => handleDragOver(e, index)}
                ondragenter={(e) => handleDragEnter(e, index)}
                ondragend={handleDragEnd}
                ondrop={(e) => handleDrop(e, index)}
                onclick={() => tabsState.setActive(tab.id)}
                onmousedown={(e) => handleMiddleClick(tab.id, e)}
                oncontextmenu={(e) => showTabMenu(e, tab)}
                role="button"
                tabindex="0"
                onkeydown={(e) => e.key === 'Enter' && tabsState.setActive(tab.id)}
            >
                <!-- PIN INDICATOR -->
                {#if tab.pinned}
                    <div class="pin-dot" transition:fade={{ duration: 150 }}></div>
                {/if}

                <div class="tab-icon">
                    <DynamicIcon name={tab.icon} size={14} />
                </div>
                
                {#if !tab.pinned}
                    <span class="tab-title">{tab.title}</span>
                    <button 
                        class="close-tab-btn" 
                        onclick={(e) => { e.stopPropagation(); tabsState.closeTab(tab.id); }}
                        aria-label="Close tab"
                    >
                        <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                {/if}
            </div>
        {/each}
    </div>
</div>

<style>
    .tab-strip {
        width: 100%;
        height: 40px;
        display: flex;
        align-items: flex-end;
        padding: 0;
        background: transparent;
        user-select: none;
        overflow: visible;
        position: relative;
        z-index: 10;
        margin-bottom: -1px;
    }

    .tab-strip.overlay-top {
        z-index: 999999;
    }

    .tabs-scroll-area {
        flex: 1;
        display: flex;
        gap: 0px;
        height: 100%;
        align-items: flex-end;
        overflow-x: auto;
        scrollbar-width: none;
        min-width: 0;
    }

    .tabs-scroll-area::-webkit-scrollbar { display: none; }

    .tab-item {
        height: 34px;
        min-width: 130px;
        max-width: 200px;
        padding: 0 12px;
        display: flex;
        align-items: center;
        gap: 10px;
        background: var(--bg-card);
        color: var(--text-dim);
        border-radius: 12px 12px 0 0;
        border: 1px solid var(--glass-border);
        border-bottom: 1px solid var(--glass-border);
        transition: all 0.2s ease;
        position: relative;
        font-size: 13px;
        font-weight: 600;
        flex-shrink: 0;
        cursor: pointer;
    }

    .tab-item.pinned {
        min-width: 48px;
        width: 48px;
        padding: 0;
        justify-content: center;
    }

    .tab-item:hover {
        background: rgba(0, 0, 0, 0.06);
        color: var(--text-main);
    }

    .tab-item.active {
        background: var(--bg-window) !important;
        color: var(--text-main) !important;
        font-weight: 800;
        z-index: 20;
        height: 40px;
        border-bottom: 1px solid transparent !important;
        box-shadow: 0 -4px 12px rgba(0,0,0,0.02);
    }

    .tab-item:not(.active) {
        border-bottom: 1px solid var(--glass-border);
    }

    .tab-item.dragging {
        opacity: 0.4;
        background: var(--bg-app);
    }

    .tab-item.drag-over {
        border-left: 2px solid var(--accent) !important;
    }

    /* PIN INDICATOR STYLE */
    .pin-dot {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 6px;
        height: 6px;
        background: var(--accent);
        border-radius: 50%;
        box-shadow: 0 0 8px var(--accent);
    }

    .tab-item.active .pin-dot {
        top: 6px;
        right: 6px;
    }

    .tab-icon { display: flex; align-items: center; opacity: 0.6; }
    .tab-item.active .tab-icon { color: var(--accent); opacity: 1; }

    .tab-title { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .close-tab-btn {
        width: 18px;
        height: 18px;
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: transparent;
        color: inherit;
        opacity: 0;
        transition: all 0.2s;
        border: none;
        cursor: pointer;
    }

    .tab-item:hover .close-tab-btn, .tab-item.active .close-tab-btn { opacity: 0.4; }
    .close-tab-btn:hover { background: rgba(0, 0, 0, 0.08); opacity: 1; color: #ff3b30; }
</style>

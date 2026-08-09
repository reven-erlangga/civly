<script lang="ts">
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { contextMenuState } from "../../../features/core/context-menu/show/stores/context-menu.stores.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade } from "svelte/transition";
    import { flip } from "svelte/animate";
    import { tick } from "svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
import { X, Pin } from "@lucide/svelte";

    const tabRefs = new Map<string, HTMLElement>();

    interface DragState {
        id: string;
        pointerId: number;
        startX: number;
        startY: number;
        offsetX: number;
        offsetY: number;
        width: number;
        height: number;
        active: boolean;
        ghostX: number;
        ghostY: number;
    }

    let drag = $state<DragState | null>(null);
    let suppressClick = false;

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
                icon: 'm-pin',
                action: () => tabsState.togglePin(tab.id)
            },
            { label: 'divider' },
            { 
                label: 'Close Tab', 
                icon: 'm-close',
                action: () => tabsState.closeTab(tab.id)
            }
        ]);
    }

    // ── Pointer-based drag & drop ──
    function onPointerDown(e: PointerEvent, tab: any) {
        if (e.button !== 0) return;
        if ((e.target as Element).closest(".close-tab-btn")) return;
        const el = e.currentTarget as HTMLElement;
        const rect = el.getBoundingClientRect();
        drag = {
            id: tab.id,
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            offsetX: e.clientX - rect.left,
            offsetY: e.clientY - rect.top,
            width: rect.width,
            height: rect.height,
            active: false,
            ghostX: e.clientX,
            ghostY: e.clientY,
        };
        suppressClick = false;
        // Listen on window so DOM reordering during drag doesn't cancel it.
        window.addEventListener("pointermove", onWindowPointerMove);
        window.addEventListener("pointerup", onWindowPointerUp);
        window.addEventListener("pointercancel", onWindowPointerUp);
    }

    function getDropIndex(clientX: number): number {
        const tabs = tabsState.tabs;
        for (let i = 0; i < tabs.length; i++) {
            const el = tabRefs.get(tabs[i].id);
            if (!el) continue;
            const rect = el.getBoundingClientRect();
            if (clientX < rect.left + rect.width / 2) return i;
        }
        return tabs.length;
    }

    function onWindowPointerMove(e: PointerEvent) {
        if (!drag || e.pointerId !== drag.pointerId) return;
        e.preventDefault();
        const d = drag;
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (!d.active && Math.hypot(dx, dy) < 6) return;
        d.active = true;
        suppressClick = true;
        d.ghostX = e.clientX;
        d.ghostY = e.clientY;

        const fromIndex = tabsState.tabs.findIndex((t) => t.id === d.id);
        if (fromIndex === -1) return;
        const rawPos = getDropIndex(e.clientX);
        let toIndex = rawPos;
        if (rawPos > fromIndex) toIndex = rawPos - 1;
        if (fromIndex !== toIndex && toIndex >= 0 && toIndex < tabsState.tabs.length) {
            tabsState.moveTab(fromIndex, toIndex);
        }
    }

    function onWindowPointerUp(e: PointerEvent) {
        if (drag && e.pointerId !== drag.pointerId) return;
        window.removeEventListener("pointermove", onWindowPointerMove);
        window.removeEventListener("pointerup", onWindowPointerUp);
        window.removeEventListener("pointercancel", onWindowPointerUp);
        drag = null;
    }

    const draggedTab = $derived.by(() => {
        const d = drag;
        return d && d.active ? tabsState.tabs.find((t) => t.id === d.id) : null;
    });
</script>

<div class="tab-strip" class:overlay-top={uiState.blockingOverlayActive}>
    <div class="tabs-scroll-area">
        {#each tabsState.tabs as tab (tab.id)}
            <div 
                class="tab-item" 
                use:registerTab={{ id: tab.id }}
                class:active={tabsState.activeTabId === tab.id}
                class:pinned={tab.pinned}
                class:dragging={drag?.active && drag.id === tab.id}
                animate:flip={{ duration: 200, easing: (t) => t }}
                draggable="false"
                onpointerdown={(e) => onPointerDown(e, tab)}
                onclick={() => { if (!suppressClick) tabsState.setActive(tab.id); suppressClick = false; }}
                onmousedown={(e) => handleMiddleClick(tab.id, e)}
                oncontextmenu={(e) => showTabMenu(e, tab)}
                role="button"
                tabindex="0"
                onkeydown={(e) => e.key === 'Enter' && tabsState.setActive(tab.id)}
            >
                <!-- PIN INDICATOR -->
                {#if tab.pinned}
                    <div class="pin-indicator" transition:fade={{ duration: 120 }}>
                        <Pin size={10} stroke-width={3} />
                    </div>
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
                        <X size={10} stroke-width={3} />
                    </button>
                {/if}
            </div>
        {/each}

        {#if drag?.active && draggedTab}
            <div
                class="drag-ghost"
                style="width:{drag.width}px; height:{drag.height}px; transform: translate({drag.ghostX - drag.offsetX}px, {drag.ghostY - drag.offsetY}px);"
            >
                <div class="tab-icon">
                    <DynamicIcon name={draggedTab.icon} size={14} />
                </div>
                {#if !draggedTab.pinned}
                    <span class="ghost-title">{draggedTab.title}</span>
                {/if}
            </div>
        {/if}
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
        font-size: calc(13px*var(--text-scale));
        font-weight: 600;
        flex-shrink: 0;
        cursor: pointer;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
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
        opacity: 0.35;
        background: var(--bg-app);
        box-shadow: none;
    }

    /* PIN INDICATOR — animated pop-in when tab is pinned */
    .pin-indicator {
        position: absolute;
        top: 3px;
        right: 3px;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--accent);
        color: #fff;
        box-shadow: 0 0 8px var(--accent);
        animation: pin-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    @keyframes pin-pop {
        0% { transform: scale(0) rotate(-120deg); opacity: 0; }
        60% { transform: scale(1.35) rotate(12deg); opacity: 1; }
        100% { transform: scale(1) rotate(0); opacity: 1; }
    }

    .tab-item.active .pin-indicator {
        top: 4px;
        right: 4px;
    }

    /* Animated collapse/expand when pinning */
    .tab-item.pinned {
        transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .tab-item:not(.pinned) {
        transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    .tab-icon { display: flex; align-items: center; opacity: 0.6; }
    .tab-item.active .tab-icon { color: var(--accent); opacity: 1; }
    .tab-item.pinned .tab-icon { opacity: 1; color: var(--accent); }

    .tab-title { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* Ghost element following the pointer while dragging */
    .drag-ghost {
        position: fixed;
        top: 0;
        left: 0;
        z-index: 999999;
        pointer-events: none;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 0 12px;
        box-sizing: border-box;
        background: var(--bg-window);
        color: var(--text-main);
        font-size: calc(13px*var(--text-scale));
        font-weight: 800;
        border: 1px solid var(--accent);
        border-radius: 12px;
        box-shadow: 0 14px 34px rgba(0, 0, 0, 0.28);
        opacity: 0.92;
        will-change: transform;
    }
    .drag-ghost .tab-icon { color: var(--accent); opacity: 1; }
    .ghost-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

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
    .close-tab-btn:hover { background: rgba(0, 0, 0, 0.08); opacity: 1; color: var(--color-danger); }
</style>

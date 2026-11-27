import { tabsState } from "$lib/stores/tabs/tabs.svelte";
import type { DragState } from "./tab-strip.type";

/**
 * TabStrip store — manages drag & drop state for tabs.
 */
export class TabStripStore {
    drag = $state<DragState | null>(null);
    suppressClick = false;

    private tabRefs = new Map<string, HTMLElement>();

    registerTab(id: string, node: HTMLElement | null) {
        if (node) {
            this.tabRefs.set(id, node);
        } else {
            this.tabRefs.delete(id);
        }
    }

    scrollActiveIntoView(activeId: string) {
        const node = this.tabRefs.get(activeId);
        node?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }

    onPointerDown(e: PointerEvent, tab: any) {
        if (e.button !== 0) return;
        if ((e.target as Element).closest(".close-tab-btn")) return;
        const el = e.currentTarget as HTMLElement;
        const rect = el.getBoundingClientRect();
        this.drag = {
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
        this.suppressClick = false;
        window.addEventListener("pointermove", this._onPointerMove);
        window.addEventListener("pointerup", this._onPointerUp);
        window.addEventListener("pointercancel", this._onPointerUp);
    }

    private getDropIndex = (clientX: number): number => {
        const tabs = tabsState.tabs;
        for (let i = 0; i < tabs.length; i++) {
            const el = this.tabRefs.get(tabs[i].id);
            if (!el) continue;
            const rect = el.getBoundingClientRect();
            if (clientX < rect.left + rect.width / 2) return i;
        }
        return tabs.length;
    };

    private _onPointerMove = (e: PointerEvent) => {
        if (!this.drag || e.pointerId !== this.drag.pointerId) return;
        e.preventDefault();
        const d = this.drag;
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (!d.active && Math.hypot(dx, dy) < 6) return;
        d.active = true;
        this.suppressClick = true;
        d.ghostX = e.clientX;
        d.ghostY = e.clientY;

        const fromIndex = tabsState.tabs.findIndex((t) => t.id === d.id);
        if (fromIndex === -1) return;
        const rawPos = this.getDropIndex(e.clientX);
        let toIndex = rawPos;
        if (rawPos > fromIndex) toIndex = rawPos - 1;
        if (fromIndex !== toIndex && toIndex >= 0 && toIndex < tabsState.tabs.length) {
            tabsState.moveTab(fromIndex, toIndex);
        }
    };

    private _onPointerUp = (e: PointerEvent) => {
        if (this.drag && e.pointerId !== this.drag.pointerId) return;
        window.removeEventListener("pointermove", this._onPointerMove);
        window.removeEventListener("pointerup", this._onPointerUp);
        window.removeEventListener("pointercancel", this._onPointerUp);
        this.drag = null;
    };

    get draggedTab() {
        const d = this.drag;
        return d && d.active ? tabsState.tabs.find((t) => t.id === d.id) ?? null : null;
    }
}

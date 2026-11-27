import { uiState } from "$lib/stores/ui/ui.svelte";

/**
 * DropZone store — manages drop handling and magnetic zone detection.
 */
export class DropZoneStore {
    zoneEl = $state<HTMLElement | null>(null);

    isMagnetic = $derived.by(() => {
        if (!uiState.isDragging || !this.zoneEl) return false;
        const rect = this.zoneEl.getBoundingClientRect();
        const buffer = 40;
        return (
            uiState.dragX >= rect.left - buffer &&
            uiState.dragX <= rect.right + buffer &&
            uiState.dragY >= rect.top - buffer &&
            uiState.dragY <= rect.bottom + buffer
        );
    });

    bindZone(el: HTMLElement | null) {
        this.zoneEl = el;
    }

    handleDrop(e?: DragEvent) {
        if (e) e.preventDefault();
        uiState.endDrag();
    }
}

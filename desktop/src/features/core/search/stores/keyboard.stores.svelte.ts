import { uiState } from "$lib/stores/ui/ui.svelte";

class KeyboardSearchState {
    activeIndex = $state(-1);

    resetIndex() {
        this.activeIndex = -1;
    }

    handleKeyDown(e: KeyboardEvent, allResults: { action: () => void }[]) {
        if (e.key === "Escape") {
            e.preventDefault();
            uiState.closeSearch();
        }
        if (e.key === "ArrowDown") {
            e.preventDefault();
            this.activeIndex = Math.min(this.activeIndex + 1, allResults.length - 1);
        }
        if (e.key === "ArrowUp") {
            e.preventDefault();
            this.activeIndex = Math.max(this.activeIndex - 1, -1);
        }
        if (
            e.key === "Enter" &&
            this.activeIndex >= 0 &&
            this.activeIndex < allResults.length
        ) {
            e.preventDefault();
            allResults[this.activeIndex].action();
            uiState.closeSearch();
        }
    }
}

export const keyboardState = new KeyboardSearchState();

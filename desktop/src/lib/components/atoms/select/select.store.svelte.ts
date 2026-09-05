import type { SelectOption } from "./select.type";

export type { SelectOption };

/**
 * Manages dropdown open/close state, position, selection, and keyboard
 * navigation for the Select atom.
 */
export class SelectStore {
    open = $state(false);
    popupPos = $state({ top: 0, left: 0, width: 0 });

    private triggerBtn: HTMLButtonElement | null = null;
    private popupEl: HTMLDivElement | null = null;

    bindTrigger(el: HTMLButtonElement | null) {
        this.triggerBtn = el;
    }

    bindPopup(el: HTMLDivElement | null) {
        this.popupEl = el;
    }

    updatePosition() {
        if (!this.triggerBtn) return;
        const rect = this.triggerBtn.getBoundingClientRect();
        const width = rect.width;
        let left = rect.left;
        if (left + width > window.innerWidth - 8) {
            left = Math.max(8, window.innerWidth - width - 8);
        }
        this.popupPos = {
            top: rect.bottom + 6,
            left,
            width,
        };
    }

    toggle(disabled: boolean) {
        if (!disabled) {
            if (!this.open) {
                this.updatePosition();
            }
            this.open = !this.open;
        }
    }

    select(option: SelectOption, disabled: boolean, setValue: (v: any) => void, onchange: (v: any) => void) {
        if (option.disabled || disabled) return;
        setValue(option.value);
        onchange(option.value);
        this.open = false;
    }

    handleKeyDown(e: KeyboardEvent, disabled: boolean) {
        if (disabled) return;
        if (e.key === "Escape") {
            this.open = false;
        } else if (e.key === "Enter" || e.key === " ") {
            if (!this.open) {
                e.preventDefault();
                this.updatePosition();
                this.open = true;
            }
        }
    }

    /** Returns cleanup function for click-outside and scroll listeners. */
    attachCloseListeners(): () => void {
        const handlePointerDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (
                this.triggerBtn && !this.triggerBtn.contains(target) &&
                this.popupEl && !this.popupEl.contains(target)
            ) {
                this.open = false;
            }
        };

        const handleScrollOrResize = () => {
            if (this.open) {
                this.updatePosition();
            }
        };

        window.addEventListener("pointerdown", handlePointerDown);
        window.addEventListener("scroll", handleScrollOrResize, true);
        window.addEventListener("resize", handleScrollOrResize);

        return () => {
            window.removeEventListener("pointerdown", handlePointerDown);
            window.removeEventListener("scroll", handleScrollOrResize, true);
            window.removeEventListener("resize", handleScrollOrResize);
        };
    }
}

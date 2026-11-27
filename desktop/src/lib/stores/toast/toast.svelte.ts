import type { ToastType } from "$lib/components/atoms";

/**
 * Global toast state.
 *
 * Mounted once in `routes/+layout.svelte`, so any module can surface a short
 * message without owning a Toast instance. A new `show()` replaces the
 * previous message and restarts the auto-hide timer.
 */
class ToastState {
    visible = $state(false);
    message = $state("");
    type = $state<ToastType>("info");
    private timer: ReturnType<typeof setTimeout> | null = null;

    show(message: string, type: ToastType = "info", duration = 3000) {
        if (this.timer) clearTimeout(this.timer);
        this.message = message;
        this.type = type;
        this.visible = true;
        this.timer = setTimeout(() => {
            this.visible = false;
            this.timer = null;
        }, duration);
    }

    hide() {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
        this.visible = false;
    }
}

export const toastState = new ToastState();

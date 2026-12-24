import { t } from "$lib/utils/i18n";
export interface ConfirmOptions {
    title?: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
}

type Resolver = (value: boolean) => void;

/**
 * Custom confirm dialog state.
 *
 * `window.confirm()` is not supported inside the Tauri webview (it always
 * resolves to `false` on macOS/Linux), so destructive actions must use this
 * dialog instead. Mounted once in `routes/+layout.svelte`.
 */
class ConfirmState {
    visible = $state(false);
    title = $state("Konfirmasi");
    message = $state("");
    confirmLabel = $state("Ya, Lanjutkan");
    cancelLabel = $state(t('common.cancel'));
    danger = $state(true);
    private resolver: Resolver | null = null;

    ask(options: ConfirmOptions): Promise<boolean> {
        this.title = options.title ?? "Konfirmasi";
        this.message = options.message;
        this.confirmLabel = options.confirmLabel ?? "Ya, Lanjutkan";
        this.cancelLabel = options.cancelLabel ?? t('common.cancel');
        this.danger = options.danger ?? true;
        this.visible = true;
        return new Promise((resolve) => {
            this.resolver = resolve;
        });
    }

    confirm() {
        this.visible = false;
        this.resolver?.(true);
        this.resolver = null;
    }

    cancel() {
        this.visible = false;
        this.resolver?.(false);
        this.resolver = null;
    }
}

export const confirmState = new ConfirmState();

export function askConfirm(
    message: string,
    opts: Partial<ConfirmOptions> = {},
): Promise<boolean> {
    return confirmState.ask({ message, ...opts });
}

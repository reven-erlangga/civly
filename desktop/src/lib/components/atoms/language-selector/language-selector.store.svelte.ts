import { getCurrentLocale, setLanguage } from "$lib/utils/i18n";

/**
 * LanguageSelector store — manages open/close state, language switching,
 * and click-outside handling.
 */
export class LanguageSelectorStore {
    open = $state(false);

    private ref: HTMLElement | null = null;

    bindRef(el: HTMLElement | null) {
        this.ref = el;
    }

    toggle() {
        this.open = !this.open;
    }

    pick(code: string) {
        setLanguage(code);
        this.open = false;
    }

    currentLabel(options: { code: string; label: string }[]): string {
        const cur = getCurrentLocale();
        return options.find((o) => o.code === cur)?.label || cur;
    }

    /** Attach click-outside listener. Returns cleanup. */
    attachCloseListeners(): () => void {
        const onDocClick = (e: MouseEvent) => {
            if (this.ref && !this.ref.contains(e.target as Node)) this.open = false;
        };
        document.addEventListener("click", onDocClick);
        return () => document.removeEventListener("click", onDocClick);
    }
}

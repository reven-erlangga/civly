import type { Theme } from "../types/index";

class ThemeState {
    theme = $state<Theme>('light');

    constructor() {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('theme') as Theme | null;
            if (saved) {
                this.theme = saved;
            } else {
                this.theme = 'light';
            }
            document.documentElement.setAttribute('data-theme', this.theme);
        }
    }

    toggle() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', this.theme);
        localStorage.setItem('theme', this.theme);
    }
}

export const themeState = new ThemeState();

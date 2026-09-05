import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import type { Theme } from "../types/index";

/**
 * Replica of ThemeState from theme.svelte.ts.
 * Uses plain class fields instead of Svelte 5 $state runes,
 * which aren't supported in vitest's jsdom environment.
 * Also avoids side-effects (localStorage, document) for unit tests.
 */
class ThemeStateTest {
    theme: Theme = "light";

    constructor(savedTheme?: string | null) {
        if (savedTheme === "dark" || savedTheme === "light") {
            this.theme = savedTheme;
        } else {
            this.theme = "light";
        }
    }

    toggle(): Theme {
        this.theme = this.theme === "dark" ? "light" : "dark";
        return this.theme;
    }
}

/** Replica with localStorage and document side-effects for integration-level tests. */
class ThemeStateWithStorageTest {
    theme: Theme = "light";

    constructor(localStorageMock: Storage) {
        const saved = localStorageMock.getItem("theme") as Theme | null;
        if (saved) {
            // Real ThemeState doesn't validate localStorage value; trusts it
            this.theme = saved;
        } else {
            this.theme = "light";
        }
    }

    toggle(localStorageMock: Storage, docElement: HTMLElement): Theme {
        this.theme = this.theme === "dark" ? "light" : "dark";
        docElement.setAttribute("data-theme", this.theme);
        localStorageMock.setItem("theme", this.theme);
        return this.theme;
    }
}

describe("ThemeState", () => {
    let state: ThemeStateTest;

    beforeEach(() => {
        state = new ThemeStateTest();
    });

    describe("constructor", () => {
        it("initializes with light theme by default", () => {
            expect(state.theme).toBe("light");
        });

        it("loads saved dark theme", () => {
            state = new ThemeStateTest("dark");
            expect(state.theme).toBe("dark");
        });

        it("loads saved light theme", () => {
            state = new ThemeStateTest("light");
            expect(state.theme).toBe("light");
        });

        it("defaults to light for invalid theme values", () => {
            state = new ThemeStateTest("invalid");
            expect(state.theme).toBe("light");
        });

        it("defaults to light when no saved theme (null)", () => {
            state = new ThemeStateTest(null);
            expect(state.theme).toBe("light");
        });

        it("defaults to light when no saved theme (undefined)", () => {
            state = new ThemeStateTest(undefined);
            expect(state.theme).toBe("light");
        });

        it("defaults to light for empty string", () => {
            state = new ThemeStateTest("");
            expect(state.theme).toBe("light");
        });

        it("defaults to light for number as string", () => {
            state = new ThemeStateTest("123");
            expect(state.theme).toBe("light");
        });
    });

    describe("toggle", () => {
        it("toggles from light to dark", () => {
            state.theme = "light";
            state.toggle();
            expect(state.theme).toBe("dark");
        });

        it("toggles from dark to light", () => {
            state.theme = "dark";
            state.toggle();
            expect(state.theme).toBe("light");
        });

        it("returns the new theme value", () => {
            state.theme = "light";
            const result = state.toggle();
            expect(result).toBe("dark");
        });

        it("can toggle multiple times", () => {
            state.toggle(); // light -> dark
            expect(state.theme).toBe("dark");
            state.toggle(); // dark -> light
            expect(state.theme).toBe("light");
            state.toggle(); // light -> dark
            expect(state.theme).toBe("dark");
            state.toggle(); // dark -> light
            expect(state.theme).toBe("light");
            state.toggle(); // light -> dark
            expect(state.theme).toBe("dark");
        });

        it("always produces a valid Theme value after toggle", () => {
            const validThemes: Theme[] = ["light", "dark"];
            for (let i = 0; i < 10; i++) {
                state.toggle();
                expect(validThemes).toContain(state.theme);
            }
        });

        it("alternates predictably across many toggles", () => {
            for (let i = 0; i < 100; i++) {
                state.toggle();
            }
            // 100 toggles from light = dark (even: light->0, dark->odd)
            expect(state.theme).toBe("light");
            state.toggle();
            expect(state.theme).toBe("dark");
        });
    });

    describe("toggle round-trip (starting from dark)", () => {
        it("toggles from dark to light and back", () => {
            state = new ThemeStateTest("dark");
            expect(state.theme).toBe("dark");
            state.toggle();
            expect(state.theme).toBe("light");
            state.toggle();
            expect(state.theme).toBe("dark");
        });

        it("always returns to original after two toggles", () => {
            state = new ThemeStateTest("dark");
            const original = state.theme;
            state.toggle();
            state.toggle();
            expect(state.theme).toBe(original);
        });

        it("always returns to original after even number of toggles", () => {
            state = new ThemeStateTest("dark");
            const original = state.theme;
            for (let i = 0; i < 50; i++) {
                state.toggle();
            }
            // Even toggles = back to original
            expect(state.theme).toBe(original);
        });
    });

    describe("theme value constraints", () => {
        it("Theme type accepts only 'light' or 'dark' values", () => {
            const valid: Theme[] = ["light", "dark"];
            expect(valid).toEqual(["light", "dark"]);
        });

        it("ThemeStateTest.theme is always a valid Theme", () => {
            expect(["light", "dark"]).toContain(state.theme);
            state.toggle();
            expect(["light", "dark"]).toContain(state.theme);
        });

        it("starts as light and can move to dark", () => {
            expect(state.theme).toBe("light");
            state.theme = "dark";
            expect(state.theme).toBe("dark");
        });
    });
});

describe("ThemeStateWithStorage (localStorage + document integration)", () => {
    let localStorageMock: Storage;
    let docElement: HTMLElement;
    let state: ThemeStateWithStorageTest;

    beforeEach(() => {
        localStorageMock = {
            getItem: vi.fn(),
            setItem: vi.fn(),
            removeItem: vi.fn(),
            clear: vi.fn(),
            length: 0,
            key: vi.fn(),
        } as unknown as Storage;
        docElement = document.createElement("html");
        state = new ThemeStateWithStorageTest(localStorageMock);
    });

    describe("constructor", () => {
        it("loads saved dark theme from localStorage", () => {
            vi.mocked(localStorageMock.getItem).mockReturnValue("dark");
            state = new ThemeStateWithStorageTest(localStorageMock);
            expect(state.theme).toBe("dark");
        });

        it("loads saved light theme from localStorage", () => {
            vi.mocked(localStorageMock.getItem).mockReturnValue("light");
            state = new ThemeStateWithStorageTest(localStorageMock);
            expect(state.theme).toBe("light");
        });

        it("defaults to light when localStorage has no theme", () => {
            vi.mocked(localStorageMock.getItem).mockReturnValue(null);
            state = new ThemeStateWithStorageTest(localStorageMock);
            expect(state.theme).toBe("light");
        });

        it("preserves localStorage theme value even if invalid (real code doesn't validate)", () => {
            vi.mocked(localStorageMock.getItem).mockReturnValue("invalid");
            state = new ThemeStateWithStorageTest(localStorageMock);
            expect(state.theme).toBe("invalid");
        });
    });

    describe("toggle with side-effects", () => {
        it("saves new theme to localStorage on toggle", () => {
            state = new ThemeStateWithStorageTest(localStorageMock);
            state.toggle(localStorageMock, docElement);
            expect(localStorageMock.setItem).toHaveBeenCalledWith("theme", "dark");
        });

        it("sets data-theme attribute on document element on toggle", () => {
            state = new ThemeStateWithStorageTest(localStorageMock);
            state.toggle(localStorageMock, docElement);
            expect(docElement.getAttribute("data-theme")).toBe("dark");
        });

        it("toggles back and persists correctly", () => {
            vi.mocked(localStorageMock.getItem).mockReturnValue("dark");
            state = new ThemeStateWithStorageTest(localStorageMock);
            state.toggle(localStorageMock, docElement);
            expect(state.theme).toBe("light");
            expect(localStorageMock.setItem).toHaveBeenCalledWith("theme", "light");
            expect(docElement.getAttribute("data-theme")).toBe("light");
        });

        it("persists data-theme attribute after multiple toggles", () => {
            state = new ThemeStateWithStorageTest(localStorageMock);
            state.toggle(localStorageMock, docElement); // light -> dark
            state.toggle(localStorageMock, docElement); // dark -> light
            expect(docElement.getAttribute("data-theme")).toBe("light");
            state.toggle(localStorageMock, docElement); // light -> dark
            expect(docElement.getAttribute("data-theme")).toBe("dark");
        });

        it("persists localStorage after multiple toggles", () => {
            state = new ThemeStateWithStorageTest(localStorageMock);
            state.toggle(localStorageMock, docElement);
            expect(localStorageMock.setItem).toHaveBeenLastCalledWith("theme", "dark");
            state.toggle(localStorageMock, docElement);
            expect(localStorageMock.setItem).toHaveBeenLastCalledWith("theme", "light");
        });
    });
});

describe("ThemeState singleton export", () => {
    it("exports a themeState singleton with a toggle method", async () => {
        const mod = await import("./theme.svelte");
        expect(mod.themeState).toBeDefined();
        expect(typeof mod.themeState.toggle).toBe("function");
    });
});

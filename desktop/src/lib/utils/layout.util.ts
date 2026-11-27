import { uiState } from "$lib/stores/ui/ui.svelte";

export type PageLayout = "full" | "center" | "left" | "right";

/**
 * Effective page layout for the current viewport.
 *
 * Honors the user's page-layout preference (set in Preferences →
 * `uiState.layout`) with mobile fallbacks: small viewports always use the
 * full-width layout so content stays readable.
 */
export function computeEffectiveLayout(
    windowWidth: number,
    fullBleed = false,
): PageLayout {
    if (fullBleed) return "full";
    if (windowWidth < 768) return "full";
    if (windowWidth < 1024 && uiState.layout !== "full") return "center";
    return uiState.layout;
}

/**
 * Responsive max-width for the content column.
 * Pixel values (not %) so CSS transitions can interpolate smoothly.
 */
export function computeMaxWidth(
    windowWidth: number,
    fullBleed = false,
): string {
    if (fullBleed || computeEffectiveLayout(windowWidth, fullBleed) === "full") {
        return "9999px";
    }
    if (windowWidth >= 1400) return "960px";
    if (windowWidth >= 1200) return "860px";
    if (windowWidth >= 1024) return "780px";
    if (windowWidth >= 900) return "700px";
    return "9999px";
}

/**
 * Margins that position the content column according to the effective
 * layout: left / center / right / full.
 */
export function computeMargins(
    windowWidth: number,
    fullBleed = false,
): { marginLeft: string; marginRight: string } {
    const layout = computeEffectiveLayout(windowWidth, fullBleed);
    const mw = computeMaxWidth(windowWidth, fullBleed);
    if (mw === "9999px") return { marginLeft: "0", marginRight: "0" };
    if (layout === "center") {
        return {
            marginLeft: `calc(max(0px, (100% - ${mw}) / 2))`,
            marginRight: `calc(max(0px, (100% - ${mw}) / 2))`,
        };
    }
    if (layout === "right") {
        return {
            marginLeft: `calc(max(0px, 100% - ${mw}))`,
            marginRight: "0",
        };
    }
    if (layout === "left") {
        return {
            marginLeft: "0",
            marginRight: `calc(max(0px, 100% - ${mw}))`,
        };
    }
    return { marginLeft: "0", marginRight: "0" };
}

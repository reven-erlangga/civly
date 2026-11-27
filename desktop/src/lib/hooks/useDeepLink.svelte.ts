import { onMount } from "svelte";
import { onOpenUrl, getCurrent } from "@tauri-apps/plugin-deep-link";
import { resolvePage } from "$lib/navigation/pages.meta";
import { openPage } from "$lib/navigation/open-page";
import { toastState } from "$lib/stores/toast/toast.svelte";
import { t } from "$lib/utils/i18n";

/**
 * Composable hook that handles civly:// deep link routing.
 * Checks for deep link on startup and subscribes to future deep links.
 * Call once inside the root layout's <script>.
 */
export function useDeepLink() {
    function handleDeepLinkUrl(url: string) {
        if (!url.startsWith("civly://")) return;
        try {
            const urlObj = new URL(url.replace("civly://", "http://localhost/"));
            const page = resolvePage(urlObj.pathname);
            if (!page) {
                // The target page no longer exists (e.g. the removed `/projects`
                // feature). Stay on the active tab and tell the user rather than
                // opening a dead tab or silently falling back to the dashboard.
                toastState.show(t("common.dataNotFound"), "error");
                console.warn(`Deep link target not found: ${url}`);
                return;
            }
            const id = urlObj.searchParams.get("id");
            openPage(page.id, {
                tabId: id ? `${page.id}-${id}` : page.id,
                title: id ?? t(page.titleKey),
                path: id ? `${page.path}?id=${encodeURIComponent(id)}` : page.path,
            });
        } catch (e) {
            console.error("Failed to parse deep link URL:", e);
        }
    }

    onMount(() => {
        // 1. Check for deep link on startup (first instance)
        getCurrent()
            .then((urls) => {
                if (urls) {
                    for (const url of urls) handleDeepLinkUrl(url);
                }
            })
            .catch((err) => {
                console.error("Failed to get current deep link URLs:", err);
            });

        // 2. Listen for future deep links while running
        let unsubscribe: (() => void) | undefined;
        onOpenUrl((urls: string[]) => {
            for (const url of urls) handleDeepLinkUrl(url);
        })
            .then((unsub) => {
                unsubscribe = unsub;
            })
            .catch((err) => {
                console.error("Deep link listener registration failed:", err);
            });

        return () => {
            if (unsubscribe) unsubscribe();
        };
    });
}

import { onMount } from "svelte";
import { onOpenUrl, getCurrent } from "@tauri-apps/plugin-deep-link";
import { tabsState } from "$lib/stores/tabs.svelte";
import { projectsState } from "$lib/stores/projects.svelte";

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
            const id = urlObj.searchParams.get("id");
            if (id) {
                const project = projectsState.projects.find((p) => p.id === id);
                if (projectsState.projects.length > 0 && !project) return;
                const title = project ? project.name : id;
                tabsState.openTab(
                    `project-${id}`,
                    title,
                    `/projects?id=${id}`,
                    "project"
                );
            }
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

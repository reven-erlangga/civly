import { check, Update } from "@tauri-apps/plugin-updater";
import { writable, derived, get } from "svelte/store";
import { t } from "$lib/utils/i18n";

export type UpdateState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available"; update: Update }
  | { status: "downloading"; progress: number; total: number }
  | { status: "downloaded" }
  | { status: "installing" }
  | { status: "up-to-date" }
  | { status: "error"; message: string };

function createUpdaterStore() {
  const state = writable<UpdateState>({ status: "idle" });
  const modalOpen = writable(false);

  const current = derived(state, ($s) => $s);
  const isChecking = derived(state, ($s) => $s.status === "checking");
  const isAvailable = derived(state, ($s) => $s.status === "available");
  const isDownloading = derived(state, ($s) => $s.status === "downloading");

  async function checkForUpdates(): Promise<void> {
    const current = get(state);
    if (current.status === "checking" || current.status === "downloading" || current.status === "installing") return;
    state.set({ status: "checking" });
    try {
      const update = await check({ timeout: 15000, allowDowngrades: false });
      if (!update) {
        state.set({ status: "up-to-date" });
        return;
      }
      state.set({ status: "available", update });
    } catch (error: any) {
      state.set({ status: "error", message: error?.message ?? t('updater.checkFailed') });
    }
  }

  async function downloadAndInstall(): Promise<void> {
    const s = get(current);
    if (s.status !== "available") return;
    state.set({ status: "downloading", progress: 0, total: 0 });
    try {
      let downloaded = 0;
      let total = 0;
      await s.update.downloadAndInstall((event) => {
        switch (event.event) {
          case "Started":
            total = event.data.contentLength ?? 0;
            state.set({ status: "downloading", progress: 0, total });
            break;
          case "Progress":
            downloaded += event.data.chunkLength;
            state.set({ status: "downloading", progress: downloaded, total });
            break;
          case "Finished":
            state.set({ status: "downloaded" });
            break;
        }
      });
      state.set({ status: "installing" });
      // The updater relaunches the app after install completes.
    } catch (error: any) {
      state.set({ status: "error", message: error?.message ?? t('updater.downloadFailed') });
    }
  }

  function reset(): void {
    state.set({ status: "idle" });
  }

  /** Open the update modal and trigger a check if nothing has run yet (menu bar / navbar entry). */
  function openModal(): void {
    modalOpen.set(true);
    if (get(current).status === "idle") checkForUpdates();
  }

  function closeModal(): void {
    modalOpen.set(false);
    reset();
  }

  return {
    state,
    current,
    isChecking,
    isAvailable,
    isDownloading,
    modalOpen,
    checkForUpdates,
    downloadAndInstall,
    reset,
    openModal,
    closeModal,
  };
}

export const updaterStore = createUpdaterStore();

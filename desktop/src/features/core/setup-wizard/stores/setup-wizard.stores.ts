import { writable, get } from "svelte/store";
import { uiState } from "$lib/stores/ui/ui.svelte";

export type WizardStep = 0 | 1 | 2;

const WIZARD_DONE_KEY = "pref_wizard_done";

function createSetupWizardStore() {
  const visible = writable(false);
  const step = writable<WizardStep>(0);
  const language = writable<string>("id");
  const layout = writable<"full" | "center" | "left" | "right">("full");
  const fontSize = writable<"small" | "medium" | "large">("medium");
  const serverUrl = writable("");
  const isFinishing = writable(false);

  function open() {
    language.set(uiState.language || "id");
    layout.set(uiState.layout);
    fontSize.set(uiState.fontSize as 'small' | 'medium' | 'large');
    serverUrl.set(uiState.serverUrl || "");
    step.set(0);
    visible.set(true);
  }

  function close() {
    visible.set(false);
  }

  function next() {
    step.update((s) => Math.min(s + 1, 2) as WizardStep);
  }

  function prev() {
    step.update((s) => Math.max(s - 1, 0) as WizardStep);
  }

  /** Persist every preference chosen in the wizard and mark it as done. */
  async function finish() {
    isFinishing.set(true);
    try {
      uiState.setLanguage(get(language));
      uiState.setLayout(get(layout));
      uiState.setFontSize(get(fontSize));
      const url = get(serverUrl).trim();
      if (url) {
        uiState.saveServerConfig(url);
      }
      localStorage.setItem(WIZARD_DONE_KEY, "1");
    } finally {
      isFinishing.set(false);
      close();
    }
  }

  return {
    visible,
    step,
    language,
    layout,
    fontSize,
    serverUrl,
    isFinishing,
    open,
    close,
    next,
    prev,
    finish,
  };
}

export const setupWizardStore = createSetupWizardStore();

/** True when the first-run wizard has already been completed. */
export function isSetupWizardDone(): boolean {
  try {
    return localStorage.getItem(WIZARD_DONE_KEY) === "1";
  } catch {
    return true; // safe default: don't block the app
  }
}

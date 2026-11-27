import { uiState } from "$lib/stores/ui/ui.svelte";
import { t } from "$lib/utils/i18n";

/**
 * ServerConfig store — manages URL input, validation, and save logic.
 */
export class ServerConfigStore {
    urlInput = $state(uiState.serverUrl || "https://api.civly.id");
    errorText = $state("");

    handleSave() {
        this.errorText = "";
        const trimmed = this.urlInput.trim();
        if (!trimmed) {
            this.errorText = t('preferences.urlEmpty');
            return;
        }

        try {
            new URL(trimmed);
            uiState.saveServerConfig(trimmed);
        } catch {
            this.errorText = t('preferences.urlInvalid');
        }
    }

    useOffline() {
        uiState.showServerConfigGate = false;
    }
}

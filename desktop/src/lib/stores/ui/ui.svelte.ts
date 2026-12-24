import { saveLocalOnly, getLocalPreferencesByPrefix } from "@shared/utils/sync.util";
import {
    type PerfTier,
    type PerfTierMode,
    type HardwareProfile,
    initPerfTier,
    getPerfTier,
    getPerfTierMode,
    getHardwareProfile,
    setPerfTierOverride,
} from "$lib/utils/perf";

export type CalendarEventType = "Urgent" | "Standard" | "Milestone";

export type CalendarEvent = {
    id: string;
    title: string;
    type: CalendarEventType;
    day: number;
    month: number;
    year: number;
    location?: string;
    startTime?: string;
    endTime?: string;
    description?: string;
    assignee?: string;
    projectId?: string;
};

class UIState {
    showProperties = $state(false);
    showNotificationsPanel = $state(false);
    showActivityPanel = $state(false);
    showPermissionGate = $state(false);
    showServerConfigGate = $state(false);
    serverUrl = $state("");
    backendApiKey = $state("");
    blockingOverlayActive = $state(false);
    showSearch = $state(false);
    showQuickActions = $state(false);
    showEventModal = $state(false);
    showEventDetail = $state(false);
    showDayEvents = $state(false);
    showDateSelector = $state(false);
    isBackendConnected = $state(false);
    selectedItem = $state<any>(null);
    selectedDate = $state<number | null>(null);
    selectedMonth = $state<number | null>(null);
    selectedYear = $state<number | null>(null);
    notificationsEnabled = $state(true);
    notificationPermissionDecision = $state<boolean | null>(null);
    microphonePermissionDecision = $state<boolean | null>(null);
    filePinEnabled = $state(false);
    pinnedFilePins = $state<Record<string, string>>({});
    pinnedProjectPins = $state<Record<string, string>>({});
    unlockedProjectIds = $state<Record<string, boolean>>({});
    calendarEvents = $state<CalendarEvent[]>([]);
    fontSize = $state("medium");
    language = $state("id");
    layout = $state<"full" | "center" | "left" | "right">("full");
    perfTier = $state<PerfTier>("high");
    perfTierMode = $state<PerfTierMode>("auto");
    hardwareProfile = $state<HardwareProfile | null>(null);

    constructor() {
        if (typeof window !== "undefined") {
            const raw = localStorage.getItem("pref_notifications_enabled");
            if (raw !== null) {
                this.notificationsEnabled = raw === "true";
            }

            const notifDecision = localStorage.getItem("pref_permission_notifications_decision");
            if (notifDecision === "true") this.notificationPermissionDecision = true;
            else if (notifDecision === "false") this.notificationPermissionDecision = false;

            const micDecision = localStorage.getItem("pref_permission_microphone_decision");
            if (micDecision === "true") this.microphonePermissionDecision = true;
            else if (micDecision === "false") this.microphonePermissionDecision = false;

            this.fontSize = localStorage.getItem("pref_font_size") || "medium";
            this.language = localStorage.getItem("pref_language") || "id";

            const savedLayout = localStorage.getItem("pref_layout");
            if (savedLayout === "center" || savedLayout === "left" || savedLayout === "right") {
                this.layout = savedLayout;
            }

            const savedServerUrl = localStorage.getItem("pref_server_url");
            this.serverUrl = savedServerUrl ?? "";

            // API key mesin-ke-mesin (bukan login): ditempel admin instansi.
            this.backendApiKey = localStorage.getItem("pref_backend_api_key") ?? "";

            // Server config is OPTIONAL & non-blocking. The app is usable offline
            // without a server; online features (sync, backup) simply
            // stay inactive until the user configures a server via Settings.
            this.showServerConfigGate = false;
            this.showPermissionGate =
                this.notificationPermissionDecision === null || this.microphonePermissionDecision === null;

            const filePinEnabled = localStorage.getItem("pref_file_pin_enabled");
            if (filePinEnabled !== null) {
                this.filePinEnabled = filePinEnabled === "true";
            }
            const pinsRaw = localStorage.getItem("pref_pinned_file_pins");
            if (pinsRaw) {
                try {
                    const obj = JSON.parse(pinsRaw);
                    if (obj && typeof obj === "object") {
                        const next: Record<string, string> = {};
                        for (const [k, v] of Object.entries(obj)) {
                            if (typeof k === "string" && typeof v === "string") next[k] = v;
                        }
                        this.pinnedFilePins = next;
                    }
                } catch {}
            }

            const projectPinsRaw = localStorage.getItem("pref_pinned_project_pins");
            if (projectPinsRaw) {
                try {
                    const obj = JSON.parse(projectPinsRaw);
                    if (obj && typeof obj === "object") {
                        const next: Record<string, string> = {};
                        for (const [k, v] of Object.entries(obj)) {
                            if (typeof k === "string" && typeof v === "string") next[k] = v;
                        }
                        this.pinnedProjectPins = next;
                    }
                } catch {}
            }

            const calendarRaw = localStorage.getItem("calendar_events");
            if (calendarRaw) {
                try {
                    const parsed = JSON.parse(calendarRaw);
                    if (Array.isArray(parsed)) {
                        const next: CalendarEvent[] = [];
                        for (const v of parsed) {
                            if (!v || typeof v !== "object") continue;
                            const anyV = v as Record<string, unknown>;
                            if (
                                typeof anyV.id === "string" &&
                                typeof anyV.title === "string" &&
                                (anyV.type === "Urgent" || anyV.type === "Standard" || anyV.type === "Milestone") &&
                                typeof anyV.day === "number" &&
                                typeof anyV.month === "number" &&
                                typeof anyV.year === "number"
                            ) {
                                next.push(anyV as CalendarEvent);
                            }
                        }
                        this.calendarEvents = next;
                    }
                } catch {}
            }

            // Performance tier detection (Rust-injected profile in Tauri)
            this.hardwareProfile = getHardwareProfile();
            this.perfTier = initPerfTier();
            this.perfTierMode = getPerfTierMode();

            this.initAsyncPreferences();
        }
    }

    private async initAsyncPreferences() {
        try {
            // Only pref_* keys: document/event JSON blobs must never be loaded
            // into JS memory at boot.
            const prefs = await getLocalPreferencesByPrefix("pref_");
            if (Object.keys(prefs).length > 0) {
                if (prefs.pref_notifications_enabled !== undefined) {
                    this.notificationsEnabled = prefs.pref_notifications_enabled === "true";
                }
                if (prefs.pref_permission_notifications_decision !== undefined) {
                    this.notificationPermissionDecision = prefs.pref_permission_notifications_decision === "true";
                }
                if (prefs.pref_permission_microphone_decision !== undefined) {
                    this.microphonePermissionDecision = prefs.pref_permission_microphone_decision === "true";
                }
                if (prefs.pref_font_size) {
                    this.fontSize = prefs.pref_font_size;
                }
                if (prefs.pref_language) {
                    this.language = prefs.pref_language;
                }
                if (prefs.pref_layout && (prefs.pref_layout === "center" || prefs.pref_layout === "left" || prefs.pref_layout === "right" || prefs.pref_layout === "full")) {
                    this.layout = prefs.pref_layout as any;
                }
                if (prefs.pref_server_url !== undefined) {
                    this.serverUrl = prefs.pref_server_url;
                }
                if (prefs.pref_server_configured === "true") {
                    this.showServerConfigGate = false;
                }
                if (prefs.pref_file_pin_enabled !== undefined) {
                    this.filePinEnabled = prefs.pref_file_pin_enabled === "true";
                }
                if (prefs.pref_perf_tier) {
                    const mode = prefs.pref_perf_tier;
                    if (mode === "auto" || mode === "low" || mode === "medium" || mode === "high") {
                        this.perfTierMode = mode;
                        this.applyPerfTierMode(mode, false);
                    }
                }
            } else {
                // Seed existing preferences into SQLite DB if empty
                this.savePreferences();
                if (this.serverUrl) {
                    saveLocalOnly("pref_server_url", this.serverUrl);
                    saveLocalOnly("pref_server_configured", "true");
                }
                saveLocalOnly("pref_font_size", this.fontSize);
                saveLocalOnly("pref_language", this.language);
                saveLocalOnly("pref_layout", this.layout);
                saveLocalOnly("pref_perf_tier", this.perfTierMode);
            }
            // SQLite may already hold both permission decisions while
            // localStorage was empty at boot (e.g. cleared/upgraded webview).
            // The constructor only read localStorage, so re-evaluate the gate
            // once the async preferences arrive; otherwise the gate stays open
            // with both rows disabled and blocks the shell forever.
            this.showPermissionGate =
                this.notificationPermissionDecision === null ||
                this.microphonePermissionDecision === null;
        } catch (e) {
            console.warn("Failed to load async preferences from SQLite:", e);
        }
    }

    private savePreferences() {
        if (typeof window === "undefined") return;
        localStorage.setItem("pref_notifications_enabled", String(this.notificationsEnabled));
        saveLocalOnly("pref_notifications_enabled", String(this.notificationsEnabled));

        if (this.notificationPermissionDecision !== null) {
            localStorage.setItem(
                "pref_permission_notifications_decision",
                String(this.notificationPermissionDecision)
            );
            saveLocalOnly("pref_permission_notifications_decision", String(this.notificationPermissionDecision));
        }
        if (this.microphonePermissionDecision !== null) {
            localStorage.setItem("pref_permission_microphone_decision", String(this.microphonePermissionDecision));
            saveLocalOnly("pref_permission_microphone_decision", String(this.microphonePermissionDecision));
        }

        localStorage.setItem("pref_file_pin_enabled", String(this.filePinEnabled));
        saveLocalOnly("pref_file_pin_enabled", String(this.filePinEnabled));

        localStorage.setItem("pref_pinned_file_pins", JSON.stringify(this.pinnedFilePins));
        saveLocalOnly("pref_pinned_file_pins", JSON.stringify(this.pinnedFilePins));

        localStorage.setItem("pref_pinned_project_pins", JSON.stringify(this.pinnedProjectPins));
        saveLocalOnly("pref_pinned_project_pins", JSON.stringify(this.pinnedProjectPins));

        localStorage.setItem("calendar_events", JSON.stringify(this.calendarEvents));
        saveLocalOnly("calendar_events", JSON.stringify(this.calendarEvents));
    }

    setNotificationsEnabled(enabled: boolean) {
        this.notificationsEnabled = enabled;
        this.savePreferences();
    }

    setNotificationPermissionDecision(decision: boolean) {
        this.notificationPermissionDecision = decision;
        this.savePreferences();
        this.showPermissionGate =
            this.notificationPermissionDecision === null || this.microphonePermissionDecision === null;
    }

    setMicrophonePermissionDecision(decision: boolean) {
        this.microphonePermissionDecision = decision;
        this.savePreferences();
        this.showPermissionGate =
            this.notificationPermissionDecision === null || this.microphonePermissionDecision === null;
    }

    closePermissionGateIfDone() {
        if (this.notificationPermissionDecision !== null && this.microphonePermissionDecision !== null) {
            this.showPermissionGate = false;
        }
    }

    resetPermissionDecisions() {
        this.notificationPermissionDecision = null;
        this.microphonePermissionDecision = null;
        if (typeof window !== "undefined") {
            localStorage.removeItem("pref_permission_notifications_decision");
            localStorage.removeItem("pref_permission_microphone_decision");
            saveLocalOnly("pref_permission_notifications_decision", "");
            saveLocalOnly("pref_permission_microphone_decision", "");
        }
        this.showPermissionGate = true;
    }

    saveServerConfig(url: string) {
        this.serverUrl = url;
        if (typeof window !== "undefined") {
            localStorage.setItem("pref_server_url", url);
            localStorage.setItem("pref_server_configured", "true");
        }
        saveLocalOnly("pref_server_url", url);
        saveLocalOnly("pref_server_configured", "true");

        this.showServerConfigGate = false;
        
        // After server is configured, process any queued sync items
        import("@shared/utils/sync.util").then(({ processSyncQueue }) => {
            processSyncQueue(url).catch(() => {});
        });
        
        // After server is configured, check if we need to show the permission gate
        if (this.notificationPermissionDecision === null || this.microphonePermissionDecision === null) {
            this.showPermissionGate = true;
        }
    }

    saveBackendApiKey(key: string) {
        this.backendApiKey = key;
        if (typeof window !== "undefined") {
            if (key) localStorage.setItem("pref_backend_api_key", key);
            else localStorage.removeItem("pref_backend_api_key");
        }
        saveLocalOnly("pref_backend_api_key", key);
        if (this.serverUrl) {
            import("@shared/utils/sync.util").then(({ processSyncQueue }) => {
                processSyncQueue(this.serverUrl).catch(() => {});
            });
        }
    }

    resetServerConfig() {
        this.serverUrl = "";
        if (typeof window !== "undefined") {
            localStorage.removeItem("pref_server_url");
            localStorage.removeItem("pref_server_configured");
        }
        saveLocalOnly("pref_server_url", "");
        saveLocalOnly("pref_server_configured", "false");

        this.showServerConfigGate = true;
        this.showPermissionGate = false;
    }

    setFontSize(size: string) {
        this.fontSize = size;
        if (typeof window !== "undefined") {
            localStorage.setItem("pref_font_size", size);
        }
        saveLocalOnly("pref_font_size", size);
    }

    setLanguage(lang: string) {
        this.language = lang;
        if (typeof window !== "undefined") {
            localStorage.setItem("pref_language", lang);
        }
        saveLocalOnly("pref_language", lang);
    }

    setLayout(layout: "full" | "center" | "left" | "right") {
        this.layout = layout;
        if (typeof window !== "undefined") {
            localStorage.setItem("pref_layout", layout);
        }
        saveLocalOnly("pref_layout", layout);
    }

    /**
     * Performance mode preference. Visual tier applies immediately; GPU flags
     * are chosen by Rust before the WebView is created and therefore change on
     * the next restart.
     */
    applyPerfTierMode(mode: PerfTierMode, persist = true) {
        this.perfTierMode = mode;
        if (persist && typeof window !== "undefined") {
            localStorage.setItem("pref_perf_tier", mode);
            saveLocalOnly("pref_perf_tier", mode);
        }
        if (mode === "auto") {
            const hw = getHardwareProfile();
            setPerfTierOverride(hw ? (hw.detectedTier ?? hw.tier) : null);
        } else {
            setPerfTierOverride(mode);
        }
        this.perfTier = getPerfTier();
    }

    setPerfTierMode(mode: PerfTierMode) {
        this.applyPerfTierMode(mode, true);
    }

    setFilePinEnabled(enabled: boolean) {
        this.filePinEnabled = enabled;
        this.savePreferences();
    }

    clearPinnedFiles() {
        this.pinnedFilePins = {};
        this.savePreferences();
    }

    isFilePinned(key: string) {
        return key in this.pinnedFilePins;
    }

    getFilePinHash(key: string) {
        return this.pinnedFilePins[key] ?? null;
    }

    pinFile(key: string, pinHash: string) {
        this.pinnedFilePins = { ...this.pinnedFilePins, [key]: pinHash };
        this.savePreferences();
    }

    unpinFile(key: string) {
        const next = { ...this.pinnedFilePins };
        delete next[key];
        this.pinnedFilePins = next;
        this.savePreferences();
    }

    isProjectPinned(projectId: string) {
        return projectId in this.pinnedProjectPins;
    }

    getProjectPinHash(projectId: string) {
        return this.pinnedProjectPins[projectId] ?? null;
    }

    pinProject(projectId: string, pinHash: string) {
        this.pinnedProjectPins = { ...this.pinnedProjectPins, [projectId]: pinHash };
        this.savePreferences();
    }

    unpinProject(projectId: string) {
        const next = { ...this.pinnedProjectPins };
        delete next[projectId];
        this.pinnedProjectPins = next;
        this.savePreferences();
    }

    isProjectUnlocked(projectId: string) {
        return this.unlockedProjectIds[projectId] === true;
    }

    unlockProject(projectId: string) {
        this.unlockedProjectIds = { ...this.unlockedProjectIds, [projectId]: true };
    }

    lockProject(projectId: string) {
        const next = { ...this.unlockedProjectIds };
        delete next[projectId];
        this.unlockedProjectIds = next;
    }

    upsertCalendarEvent(input: Omit<CalendarEvent, "id"> & { id?: string }) {
        const id = input.id ?? `EVT-${Date.now()}`;
        const nextEvent: CalendarEvent = { ...input, id };
        const idx = this.calendarEvents.findIndex((e) => e.id === id);
        if (idx === -1) {
            this.calendarEvents = [nextEvent, ...this.calendarEvents];
        } else {
            const next = [...this.calendarEvents];
            next[idx] = nextEvent;
            this.calendarEvents = next;
        }
        this.savePreferences();
        return id;
    }

    deleteCalendarEvent(id: string) {
        this.calendarEvents = this.calendarEvents.filter((e) => e.id !== id);
        this.savePreferences();
    }

    setBlockingOverlayActive(active: boolean) {
        this.blockingOverlayActive = active;
    }

    // DROP ZONE STATE
    isDragging = $state(false);
    isReturning = $state(false); // NEW: Track the "fly-back" animation
    dragX = $state(0);
    dragY = $state(0);
    startX = $state(0); // NEW: Original position
    startY = $state(0);
    dragItem = $state<any>(null);
    stagedItems = $state<any[]>([]);

    openProperties(item: any) {
        this.selectedItem = item;
        this.showProperties = true;
        this.showQuickActions = false;
        this.showNotificationsPanel = false;
    }

    closeProperties() {
        this.showProperties = false;
    }

    toggleNotificationsPanel() {
        this.showNotificationsPanel = !this.showNotificationsPanel;
        if (this.showNotificationsPanel) {
            this.showProperties = false;
        }
    }

    toggleActivityPanel() {
        this.showActivityPanel = !this.showActivityPanel;
        if (this.showActivityPanel) {
            this.showProperties = false;
            this.showNotificationsPanel = false;
        }
    }

    closeActivityPanel() {
        this.showActivityPanel = false;
    }

    openSearch() {
        this.showSearch = true;
    }

    closeSearch() {
        this.showSearch = false;
    }

    openQuickActions() {
        this.showQuickActions = true;
        this.showProperties = false;
        this.showNotificationsPanel = false;
    }

    closeQuickActions() {
        this.showQuickActions = false;
    }

    toggleQuickActions() {
        this.showQuickActions = !this.showQuickActions;
        if (this.showQuickActions) {
            this.showProperties = false;
            this.showNotificationsPanel = false;
        }
    }

    openEventModal(day: number | null = null, month?: number, year?: number) {
        const now = new Date();
        this.selectedDate = day;
        this.selectedMonth = month ?? this.selectedMonth ?? now.getMonth();
        this.selectedYear = year ?? this.selectedYear ?? now.getFullYear();
        this.showEventModal = true;
        this.showEventDetail = false;
        this.showDayEvents = false;
    }

    closeEventModal() {
        this.showEventModal = false;
        this.selectedDate = null;
    }

    openEventDetail() {
        this.showEventDetail = true;
        this.showEventModal = false;
        this.showDayEvents = false;
    }

    closeEventDetail() {
        this.showEventDetail = false;
    }

    openDayEvents(day: number, month?: number, year?: number) {
        const now = new Date();
        this.selectedDate = day;
        this.selectedMonth = month ?? this.selectedMonth ?? now.getMonth();
        this.selectedYear = year ?? this.selectedYear ?? now.getFullYear();
        this.showDayEvents = true;
    }

    closeDayEvents() {
        this.showDayEvents = false;
    }

    openDateSelector() {
        this.showDateSelector = true;
    }

    closeDateSelector() {
        this.showDateSelector = false;
    }

    setBackendConnected(connected: boolean) {
        this.isBackendConnected = connected;
    }

    // DROP ZONE METHODS
    startDrag(item: any, x: number, y: number, startX: number, startY: number) {
        this.dragItem = item;
        this.startX = startX;
        this.startY = startY;
        this.isDragging = true;
        this.isReturning = false;
        this.dragX = x;
        this.dragY = y;
    }

    updateDrag(x: number, y: number) {
        if (this.isReturning) return;
        this.dragX = x;
        this.dragY = y;
    }

    endDrag(shouldReturn: boolean = false) {
        if (shouldReturn) {
            this.isReturning = true;
            this.dragX = this.startX;
            this.dragY = this.startY;
            
            setTimeout(() => {
                this.isDragging = false;
                this.isReturning = false;
                this.dragItem = null;
            }, 600); // Wait for transition
        } else {
            this.isDragging = false;
            this.dragItem = null;
        }
    }

    stageItems(items: any[]) {
        const newItems = items.filter(item => !this.stagedItems.some(s => s.id === item.id));
        this.stagedItems = [...this.stagedItems, ...newItems];
    }

    clearStaging() {
        this.stagedItems = [];
    }

    removeStagedItem(id: string) {
        this.stagedItems = this.stagedItems.filter(item => item.id !== id);
    }
}

export const uiState = new UIState();

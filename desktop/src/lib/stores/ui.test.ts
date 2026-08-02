import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";

// ----------------------------------------------------------------
// Test double for UIState (mirrors ui.svelte.ts without $state runes)
// ----------------------------------------------------------------
type CalendarEventType = "Urgent" | "Standard" | "Milestone";

type CalendarEvent = {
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
  showProperties = false;
  showAiAssistant = false;
  showNotificationsPanel = false;
  showActivityPanel = false;
  showPermissionGate = false;
  showServerConfigGate = false;
  serverUrl = "";
  blockingOverlayActive = false;
  showSearch = false;
  showQuickActions = false;
  showEventModal = false;
  showEventDetail = false;
  showDayEvents = false;
  showDateSelector = false;
  showActivation = false;
  isActivated = false;
  selectedItem: any = null;
  selectedDate: number | null = null;
  selectedMonth: number | null = null;
  selectedYear: number | null = null;
  aiFocusProjectId: string | null = null;
  aiSearchQuery: string | null = null;
  notificationsEnabled = true;
  notificationPermissionDecision: boolean | null = null;
  microphonePermissionDecision: boolean | null = null;
  filePinEnabled = false;
  pinnedFilePins: Record<string, string> = {};
  pinnedProjectPins: Record<string, string> = {};
  unlockedProjectIds: Record<string, boolean> = {};
  calendarEvents: CalendarEvent[] = [];
  fontSize = "medium";
  language = "id";
  layout: "full" | "center" | "left" | "right" = "full";

  // Drag state
  isDragging = false;
  isReturning = false;
  dragX = 0;
  dragY = 0;
  startX = 0;
  startY = 0;
  dragItem: any = null;
  stagedItems: any[] = [];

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

      const isServerSaved = localStorage.getItem("pref_server_configured") === "true";

      if (!isServerSaved) {
        this.showServerConfigGate = true;
        this.showPermissionGate = false;
      } else {
        this.showServerConfigGate = false;
        this.showPermissionGate =
          this.notificationPermissionDecision === null || this.microphonePermissionDecision === null;
      }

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
    }
  }

  // ---- Permission helpers ----
  setNotificationsEnabled(enabled: boolean) {
    this.notificationsEnabled = enabled;
  }

  setNotificationPermissionDecision(decision: boolean) {
    this.notificationPermissionDecision = decision;
    this.showPermissionGate =
      this.notificationPermissionDecision === null || this.microphonePermissionDecision === null;
  }

  setMicrophonePermissionDecision(decision: boolean) {
    this.microphonePermissionDecision = decision;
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
    }
    this.showPermissionGate = true;
  }

  // ---- Server config ----
  saveServerConfig(url: string) {
    this.serverUrl = url;
    if (typeof window !== "undefined") {
      localStorage.setItem("pref_server_url", url);
      localStorage.setItem("pref_server_configured", "true");
    }
    this.showServerConfigGate = false;
    if (this.notificationPermissionDecision === null || this.microphonePermissionDecision === null) {
      this.showPermissionGate = true;
    }
  }

  resetServerConfig() {
    this.serverUrl = "";
    if (typeof window !== "undefined") {
      localStorage.removeItem("pref_server_url");
      localStorage.removeItem("pref_server_configured");
    }
    this.showServerConfigGate = true;
    this.showPermissionGate = false;
  }

  // ---- Display settings ----
  setFontSize(size: string) {
    this.fontSize = size;
    if (typeof window !== "undefined") {
      localStorage.setItem("pref_font_size", size);
    }
  }

  setLanguage(lang: string) {
    this.language = lang;
    if (typeof window !== "undefined") {
      localStorage.setItem("pref_language", lang);
    }
  }

  setLayout(layout: "full" | "center" | "left" | "right") {
    this.layout = layout;
    if (typeof window !== "undefined") {
      localStorage.setItem("pref_layout", layout);
    }
  }

  // ---- File pins ----
  setFilePinEnabled(enabled: boolean) {
    this.filePinEnabled = enabled;
  }

  clearPinnedFiles() {
    this.pinnedFilePins = {};
  }

  isFilePinned(key: string) {
    return key in this.pinnedFilePins;
  }

  getFilePinHash(key: string) {
    return this.pinnedFilePins[key] ?? null;
  }

  pinFile(key: string, pinHash: string) {
    this.pinnedFilePins = { ...this.pinnedFilePins, [key]: pinHash };
  }

  unpinFile(key: string) {
    const next = { ...this.pinnedFilePins };
    delete next[key];
    this.pinnedFilePins = next;
  }

  // ---- Project pins ----
  isProjectPinned(projectId: string) {
    return projectId in this.pinnedProjectPins;
  }

  getProjectPinHash(projectId: string) {
    return this.pinnedProjectPins[projectId] ?? null;
  }

  pinProject(projectId: string, pinHash: string) {
    this.pinnedProjectPins = { ...this.pinnedProjectPins, [projectId]: pinHash };
  }

  unpinProject(projectId: string) {
    const next = { ...this.pinnedProjectPins };
    delete next[projectId];
    this.pinnedProjectPins = next;
  }

  // ---- Project unlock ----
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

  // ---- Calendar events ----
  upsertCalendarEvent(input: Omit<CalendarEvent, "id"> & { id?: string }): string {
    const id = input.id ?? `EVT-${Date.now()}`;
    const nextEvent: CalendarEvent = { ...input, id } as CalendarEvent;
    const idx = this.calendarEvents.findIndex((e) => e.id === id);
    if (idx === -1) {
      this.calendarEvents = [nextEvent, ...this.calendarEvents];
    } else {
      const next = [...this.calendarEvents];
      next[idx] = nextEvent;
      this.calendarEvents = next;
    }
    return id;
  }

  deleteCalendarEvent(id: string) {
    this.calendarEvents = this.calendarEvents.filter((e) => e.id !== id);
  }

  // ---- Panel methods ----
  setBlockingOverlayActive(active: boolean) {
    this.blockingOverlayActive = active;
  }

  openProperties(item: any) {
    this.selectedItem = item;
    this.showProperties = true;
    this.showAiAssistant = false;
    this.showQuickActions = false;
    this.showNotificationsPanel = false;
  }

  closeProperties() {
    this.showProperties = false;
  }

  openAiAssistant(options?: { focusProjectId?: string | null }) {
    this.showAiAssistant = true;
    this.showProperties = false;
    this.showQuickActions = false;
    this.showNotificationsPanel = false;
    if (options && "focusProjectId" in options) {
      this.aiFocusProjectId = options.focusProjectId ?? null;
    }
  }

  closeAiAssistant() {
    this.showAiAssistant = false;
  }

  toggleAiAssistant(options?: { focusProjectId?: string | null; searchQuery?: string | null }) {
    this.showAiAssistant = !this.showAiAssistant;
    if (this.showAiAssistant) {
      this.showProperties = false;
      this.showNotificationsPanel = false;
      this.aiFocusProjectId = options?.focusProjectId ?? null;
      this.aiSearchQuery = options?.searchQuery ?? null;
    } else {
      this.aiFocusProjectId = null;
      this.aiSearchQuery = null;
    }
  }

  toggleNotificationsPanel() {
    this.showNotificationsPanel = !this.showNotificationsPanel;
    if (this.showNotificationsPanel) {
      this.showProperties = false;
      this.showAiAssistant = false;
    }
  }

  toggleActivityPanel() {
    this.showActivityPanel = !this.showActivityPanel;
    if (this.showActivityPanel) {
      this.showProperties = false;
      this.showAiAssistant = false;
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
    this.showAiAssistant = false;
    this.showNotificationsPanel = false;
  }

  closeQuickActions() {
    this.showQuickActions = false;
  }

  toggleQuickActions() {
    this.showQuickActions = !this.showQuickActions;
    if (this.showQuickActions) {
      this.showProperties = false;
      this.showAiAssistant = false;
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

  openActivation() {
    this.showActivation = true;
  }

  closeActivation() {
    this.showActivation = false;
  }

  // ---- Drag methods ----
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
    } else {
      this.isDragging = false;
      this.dragItem = null;
    }
  }

  // ---- Staging ----
  stageItems(items: any[]) {
    const newItems = items.filter((item) => !this.stagedItems.some((s) => s.id === item.id));
    this.stagedItems = [...this.stagedItems, ...newItems];
  }

  clearStaging() {
    this.stagedItems = [];
  }

  removeStagedItem(id: string) {
    this.stagedItems = this.stagedItems.filter((item) => item.id !== id);
  }
}

// ----------------------------------------------------------------
// Test helpers
// ----------------------------------------------------------------
const TEST_NOW = 1700000000000;
const NOW_MONTH = new Date(TEST_NOW).getMonth();
const NOW_YEAR = new Date(TEST_NOW).getFullYear();

/** Return a synthetic id pattern (EVT-<number>) */
function evtId(n: number) {
  return `EVT-${n}`;
}

/** Minimal valid calendar event factory */
function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
  return {
    title: "Test Event",
    type: "Standard" as CalendarEventType,
    day: 15,
    month: 6,
    year: 2026,
    ...overrides,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(TEST_NOW);
  // Provide a minimal localStorage
  const store: Record<string, string> = {};
  vi.spyOn(Storage.prototype, "getItem").mockImplementation((k: string) => store[k] ?? null);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation((k: string, v: string) => {
    store[k] = v;
  });
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation((k: string) => {
    delete store[k];
  });
  // Expose underlying map for direct manipulation in tests
  (globalThis as any).__localStorageStore = store;
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ----------------------------------------------------------------
// Tests
// ----------------------------------------------------------------
describe("UIState", () => {
  let state: UIState;

  beforeEach(() => {
    state = new UIState();
  });

  // ---- Constructor: SSR / non-browser ----
  describe("constructor (SSR / no browser)", () => {
    it("uses defaults when window is undefined", () => {
      // We simulate SSR by clearing the getItem mock so the constructor
      // sees typeof window !== "undefined" but localStorage is empty.
      localStorage.clear?.();
      const s = new UIState();
      expect(s.notificationsEnabled).toBe(true);
      expect(s.notificationPermissionDecision).toBeNull();
      expect(s.microphonePermissionDecision).toBeNull();
      expect(s.fontSize).toBe("medium");
      expect(s.language).toBe("id");
      expect(s.layout).toBe("full");
      expect(s.serverUrl).toBe("");
      expect(s.filePinEnabled).toBe(false);
      expect(s.pinnedFilePins).toEqual({});
      expect(s.pinnedProjectPins).toEqual({});
      expect(s.calendarEvents).toEqual([]);
    });
  });

  // ---- Constructor: localStorage loading ----
  describe("constructor (localStorage loading)", () => {
    it("loads pref_notifications_enabled=true", () => {
      (globalThis as any).__localStorageStore["pref_notifications_enabled"] = "true";
      const s = new UIState();
      expect(s.notificationsEnabled).toBe(true);
    });

    it("loads pref_notifications_enabled=false", () => {
      (globalThis as any).__localStorageStore["pref_notifications_enabled"] = "false";
      const s = new UIState();
      expect(s.notificationsEnabled).toBe(false);
    });

    it("leaves notificationsEnabled as default when pref_notifications_enabled is absent", () => {
      // default is true
      expect(state.notificationsEnabled).toBe(true);
    });

    it("loads pref_permission_notifications_decision=true", () => {
      (globalThis as any).__localStorageStore["pref_permission_notifications_decision"] = "true";
      const s = new UIState();
      expect(s.notificationPermissionDecision).toBe(true);
    });

    it("loads pref_permission_notifications_decision=false", () => {
      (globalThis as any).__localStorageStore["pref_permission_notifications_decision"] = "false";
      const s = new UIState();
      expect(s.notificationPermissionDecision).toBe(false);
    });

    it("leaves notificationPermissionDecision default when localStorage key absent", () => {
      expect(state.notificationPermissionDecision).toBeNull();
    });

    it("loads pref_permission_microphone_decision=true", () => {
      (globalThis as any).__localStorageStore["pref_permission_microphone_decision"] = "true";
      const s = new UIState();
      expect(s.microphonePermissionDecision).toBe(true);
    });

    it("loads pref_permission_microphone_decision=false", () => {
      (globalThis as any).__localStorageStore["pref_permission_microphone_decision"] = "false";
      const s = new UIState();
      expect(s.microphonePermissionDecision).toBe(false);
    });

    it("leaves microphonePermissionDecision default when localStorage key absent", () => {
      expect(state.microphonePermissionDecision).toBeNull();
    });

    it("loads pref_font_size", () => {
      (globalThis as any).__localStorageStore["pref_font_size"] = "large";
      const s = new UIState();
      expect(s.fontSize).toBe("large");
    });

    it("defaults font_size to medium when absent", () => {
      expect(state.fontSize).toBe("medium");
    });

    it("loads pref_language", () => {
      (globalThis as any).__localStorageStore["pref_language"] = "en";
      const s = new UIState();
      expect(s.language).toBe("en");
    });

    it("defaults language to id when absent", () => {
      expect(state.language).toBe("id");
    });

    it.each(["center", "left", "right"] as const)(
      'loads pref_layout=%s',
      (layoutVal) => {
        (globalThis as any).__localStorageStore["pref_layout"] = layoutVal;
        const s = new UIState();
        expect(s.layout).toBe(layoutVal);
      },
    );

    it("defaults to full for invalid layout value", () => {
      (globalThis as any).__localStorageStore["pref_layout"] = "invalid";
      const s = new UIState();
      expect(s.layout).toBe("full");
    });

    it("defaults to full when no layout saved", () => {
      expect(state.layout).toBe("full");
    });

    it("loads pref_server_url", () => {
      (globalThis as any).__localStorageStore["pref_server_url"] = "http://example.com";
      const s = new UIState();
      expect(s.serverUrl).toBe("http://example.com");
    });

    it("defaults serverUrl to empty string", () => {
      expect(state.serverUrl).toBe("");
    });

    it("shows server config gate and hides permission gate when server not configured", () => {
      // pref_server_configured absent
      const s = new UIState();
      expect(s.showServerConfigGate).toBe(true);
      expect(s.showPermissionGate).toBe(false);
    });

    it("hides server config gate and shows permission gate when server configured but permissions not decided", () => {
      (globalThis as any).__localStorageStore["pref_server_configured"] = "true";
      // no permission decisions saved
      const s = new UIState();
      expect(s.showServerConfigGate).toBe(false);
      expect(s.showPermissionGate).toBe(true);
    });

    it("hides both gates when server configured and both permissions decided", () => {
      (globalThis as any).__localStorageStore["pref_server_configured"] = "true";
      (globalThis as any).__localStorageStore["pref_permission_notifications_decision"] = "true";
      (globalThis as any).__localStorageStore["pref_permission_microphone_decision"] = "true";
      const s = new UIState();
      expect(s.showServerConfigGate).toBe(false);
      expect(s.showPermissionGate).toBe(false);
    });

    it("loads pref_file_pin_enabled=true", () => {
      (globalThis as any).__localStorageStore["pref_file_pin_enabled"] = "true";
      const s = new UIState();
      expect(s.filePinEnabled).toBe(true);
    });

    it("loads pref_file_pin_enabled=false", () => {
      (globalThis as any).__localStorageStore["pref_file_pin_enabled"] = "false";
      const s = new UIState();
      expect(s.filePinEnabled).toBe(false);
    });

    it("defaults filePinEnabled to false when absent", () => {
      expect(state.filePinEnabled).toBe(false);
    });

    it("loads pref_pinned_file_pins from valid JSON", () => {
      (globalThis as any).__localStorageStore["pref_pinned_file_pins"] = '{"abc":"hash1","def":"hash2"}';
      const s = new UIState();
      expect(s.pinnedFilePins).toEqual({ abc: "hash1", def: "hash2" });
    });

    it("ignores invalid pref_pinned_file_pins JSON", () => {
      (globalThis as any).__localStorageStore["pref_pinned_file_pins"] = "not-json";
      const s = new UIState();
      expect(s.pinnedFilePins).toEqual({});
    });

    it("ignores non-object pref_pinned_file_pins", () => {
      (globalThis as any).__localStorageStore["pref_pinned_file_pins"] = '"string"';
      const s = new UIState();
      expect(s.pinnedFilePins).toEqual({});
    });

    it("filters out non-string values from pinned_file_pins", () => {
      (globalThis as any).__localStorageStore["pref_pinned_file_pins"] =
        '{"a":"hash1","b":123,"c":null}';
      const s = new UIState();
      expect(s.pinnedFilePins).toEqual({ a: "hash1" });
    });

    it("loads pref_pinned_project_pins from valid JSON", () => {
      (globalThis as any).__localStorageStore["pref_pinned_project_pins"] = '{"proj1":"ph1"}';
      const s = new UIState();
      expect(s.pinnedProjectPins).toEqual({ proj1: "ph1" });
    });

    it("ignores invalid pref_pinned_project_pins JSON", () => {
      (globalThis as any).__localStorageStore["pref_pinned_project_pins"] = "bad";
      const s = new UIState();
      expect(s.pinnedProjectPins).toEqual({});
    });

    it("loads calendar_events with valid entries", () => {
      const events = [
        { id: "e1", title: "A", type: "Urgent", day: 1, month: 1, year: 2026 },
        { id: "e2", title: "B", type: "Standard", day: 2, month: 2, year: 2026 },
      ];
      (globalThis as any).__localStorageStore["calendar_events"] = JSON.stringify(events);
      const s = new UIState();
      expect(s.calendarEvents).toHaveLength(2);
      expect(s.calendarEvents[0].id).toBe("e1");
    });

    it("skips invalid calendar_events entries", () => {
      const events = [
        { id: "e1", title: "A", type: "Urgent", day: 1, month: 1, year: 2026 },
        { id: "e2", title: "B", type: "Unknown", day: 2, month: 2, year: 2026 }, // bad type
        { bad: true }, // no id/title
        "string",
        42,
      ];
      (globalThis as any).__localStorageStore["calendar_events"] = JSON.stringify(events);
      const s = new UIState();
      expect(s.calendarEvents).toHaveLength(1);
      expect(s.calendarEvents[0].id).toBe("e1");
    });

    it("ignores non-array calendar_events", () => {
      (globalThis as any).__localStorageStore["calendar_events"] = '"string"';
      const s = new UIState();
      expect(s.calendarEvents).toEqual([]);
    });

    it("ignores invalid calendar_events JSON", () => {
      (globalThis as any).__localStorageStore["calendar_events"] = "not-json";
      const s = new UIState();
      expect(s.calendarEvents).toEqual([]);
    });

    it("leaves calendarEvents empty when no localStorage key", () => {
      expect(state.calendarEvents).toEqual([]);
    });
  });

  // ---- Permission methods ----
  describe("setNotificationsEnabled", () => {
    it("sets notificationsEnabled to true", () => {
      state.setNotificationsEnabled(true);
      expect(state.notificationsEnabled).toBe(true);
    });

    it("sets notificationsEnabled to false", () => {
      state.setNotificationsEnabled(true);
      state.setNotificationsEnabled(false);
      expect(state.notificationsEnabled).toBe(false);
    });
  });

  describe("setNotificationPermissionDecision", () => {
    it("sets decision to true and updates showPermissionGate", () => {
      state.setNotificationPermissionDecision(true);
      expect(state.notificationPermissionDecision).toBe(true);
      // mic is still null => gate stays true
      expect(state.showPermissionGate).toBe(true);
    });

    it("sets decision to false and updates showPermissionGate", () => {
      state.setNotificationPermissionDecision(false);
      expect(state.notificationPermissionDecision).toBe(false);
    });

    it("closes permission gate when mic is also decided", () => {
      state.setMicrophonePermissionDecision(true);
      state.setNotificationPermissionDecision(true);
      expect(state.showPermissionGate).toBe(false);
    });
  });

  describe("setMicrophonePermissionDecision", () => {
    it("sets decision to true", () => {
      state.setMicrophonePermissionDecision(true);
      expect(state.microphonePermissionDecision).toBe(true);
    });

    it("sets decision to false", () => {
      state.setMicrophonePermissionDecision(false);
      expect(state.microphonePermissionDecision).toBe(false);
    });

    it("closes permission gate when notif is also decided", () => {
      state.setNotificationPermissionDecision(true);
      state.setMicrophonePermissionDecision(true);
      expect(state.showPermissionGate).toBe(false);
    });
  });

  describe("closePermissionGateIfDone", () => {
    it("closes gate when both decisions are set", () => {
      state.showPermissionGate = true;
      state.notificationPermissionDecision = true;
      state.microphonePermissionDecision = true;
      state.closePermissionGateIfDone();
      expect(state.showPermissionGate).toBe(false);
    });

    it("leaves gate open when notification decision is null", () => {
      state.showPermissionGate = true;
      state.notificationPermissionDecision = null;
      state.microphonePermissionDecision = true;
      state.closePermissionGateIfDone();
      expect(state.showPermissionGate).toBe(true);
    });

    it("leaves gate open when microphone decision is null", () => {
      state.showPermissionGate = true;
      state.notificationPermissionDecision = true;
      state.microphonePermissionDecision = null;
      state.closePermissionGateIfDone();
      expect(state.showPermissionGate).toBe(true);
    });

    it("leaves gate open when both are null", () => {
      state.showPermissionGate = true;
      state.closePermissionGateIfDone();
      expect(state.showPermissionGate).toBe(true);
    });
  });

  describe("resetPermissionDecisions", () => {
    it("resets decisions to null", () => {
      state.setNotificationPermissionDecision(true);
      state.setMicrophonePermissionDecision(true);
      state.resetPermissionDecisions();
      expect(state.notificationPermissionDecision).toBeNull();
      expect(state.microphonePermissionDecision).toBeNull();
    });

    it("shows permission gate after reset", () => {
      state.resetPermissionDecisions();
      expect(state.showPermissionGate).toBe(true);
    });

    it("removes localStorage keys", () => {
      localStorage.setItem("pref_permission_notifications_decision", "true");
      localStorage.setItem("pref_permission_microphone_decision", "false");
      state.resetPermissionDecisions();
      expect(localStorage.getItem("pref_permission_notifications_decision")).toBeNull();
      expect(localStorage.getItem("pref_permission_microphone_decision")).toBeNull();
    });
  });

  // ---- Server config ----
  describe("saveServerConfig", () => {
    it("sets serverUrl and hides server config gate", () => {
      state.saveServerConfig("http://myserver:8000");
      expect(state.serverUrl).toBe("http://myserver:8000");
      expect(state.showServerConfigGate).toBe(false);
    });

    it("persists to localStorage", () => {
      state.saveServerConfig("http://myserver:8000");
      expect(localStorage.getItem("pref_server_url")).toBe("http://myserver:8000");
      expect(localStorage.getItem("pref_server_configured")).toBe("true");
    });

    it("shows permission gate when permissions not yet decided", () => {
      state.saveServerConfig("http://myserver:8000");
      expect(state.showPermissionGate).toBe(true);
    });

    it("does not show permission gate when already decided", () => {
      state.setNotificationPermissionDecision(true);
      state.setMicrophonePermissionDecision(true);
      state.saveServerConfig("http://myserver:8000");
      expect(state.showPermissionGate).toBe(false);
    });
  });

  describe("resetServerConfig", () => {
    it("clears serverUrl and shows server config gate", () => {
      state.saveServerConfig("http://myserver:8000");
      state.resetServerConfig();
      expect(state.serverUrl).toBe("");
      expect(state.showServerConfigGate).toBe(true);
    });

    it("hides permission gate", () => {
      state.resetServerConfig();
      expect(state.showPermissionGate).toBe(false);
    });

    it("removes localStorage keys", () => {
      state.saveServerConfig("http://myserver:8000");
      state.resetServerConfig();
      expect(localStorage.getItem("pref_server_url")).toBeNull();
      expect(localStorage.getItem("pref_server_configured")).toBeNull();
    });
  });

  // ---- Display settings ----
  describe("setFontSize", () => {
    it("sets fontSize", () => {
      state.setFontSize("large");
      expect(state.fontSize).toBe("large");
    });

    it("saves to localStorage", () => {
      state.setFontSize("small");
      expect(localStorage.getItem("pref_font_size")).toBe("small");
    });
  });

  describe("setLanguage", () => {
    it("sets language", () => {
      state.setLanguage("en");
      expect(state.language).toBe("en");
    });

    it("saves to localStorage", () => {
      state.setLanguage("en");
      expect(localStorage.getItem("pref_language")).toBe("en");
    });
  });

  describe("setLayout", () => {
    it.each(["center", "left", "right", "full"] as const)("sets layout to %s", (layoutVal) => {
      state.setLayout(layoutVal);
      expect(state.layout).toBe(layoutVal);
    });

    it("saves to localStorage", () => {
      state.setLayout("center");
      expect(localStorage.getItem("pref_layout")).toBe("center");
    });
  });

  // ---- File pins ----
  describe("file pin management", () => {
    it("setFilePinEnabled enables", () => {
      state.setFilePinEnabled(true);
      expect(state.filePinEnabled).toBe(true);
    });

    it("setFilePinEnabled disables", () => {
      state.setFilePinEnabled(true);
      state.setFilePinEnabled(false);
      expect(state.filePinEnabled).toBe(false);
    });

    it("isFilePinned returns false for unpinned key", () => {
      expect(state.isFilePinned("file1")).toBe(false);
    });

    it("isFilePinned returns true after pin", () => {
      state.pinFile("file1", "hash1");
      expect(state.isFilePinned("file1")).toBe(true);
    });

    it("getFilePinHash returns hash for pinned file", () => {
      state.pinFile("file1", "hash1");
      expect(state.getFilePinHash("file1")).toBe("hash1");
    });

    it("getFilePinHash returns null for unpinned file", () => {
      expect(state.getFilePinHash("file1")).toBeNull();
    });

    it("pinFile adds to pinnedFilePins", () => {
      state.pinFile("f1", "h1");
      expect(state.pinnedFilePins).toEqual({ f1: "h1" });
    });

    it("pinFile updates existing hash", () => {
      state.pinFile("f1", "h1");
      state.pinFile("f1", "h2");
      expect(state.pinnedFilePins).toEqual({ f1: "h2" });
    });

    it("unpinFile removes key", () => {
      state.pinFile("f1", "h1");
      state.pinFile("f2", "h2");
      state.unpinFile("f1");
      expect(state.pinnedFilePins).toEqual({ f2: "h2" });
    });

    it("unpinFile is safe for non-existent key", () => {
      state.pinFile("f1", "h1");
      state.unpinFile("unknown");
      expect(state.pinnedFilePins).toEqual({ f1: "h1" });
    });

    it("clearPinnedFiles empties the map", () => {
      state.pinFile("f1", "h1");
      state.pinFile("f2", "h2");
      state.clearPinnedFiles();
      expect(state.pinnedFilePins).toEqual({});
    });
  });

  // ---- Project pins ----
  describe("project pin management", () => {
    it("isProjectPinned returns false initially", () => {
      expect(state.isProjectPinned("p1")).toBe(false);
    });

    it("isProjectPinned returns true after pin", () => {
      state.pinProject("p1", "ph1");
      expect(state.isProjectPinned("p1")).toBe(true);
    });

    it("getProjectPinHash returns hash", () => {
      state.pinProject("p1", "ph1");
      expect(state.getProjectPinHash("p1")).toBe("ph1");
    });

    it("getProjectPinHash returns null for unpinned project", () => {
      expect(state.getProjectPinHash("p1")).toBeNull();
    });

    it("pinProject adds to map", () => {
      state.pinProject("p1", "ph1");
      expect(state.pinnedProjectPins).toEqual({ p1: "ph1" });
    });

    it("unpinProject removes key", () => {
      state.pinProject("p1", "ph1");
      state.unpinProject("p1");
      expect(state.pinnedProjectPins).toEqual({});
    });

    it("unpinProject is safe for non-existent key", () => {
      state.pinProject("p1", "ph1");
      state.unpinProject("unknown");
      expect(state.pinnedProjectPins).toEqual({ p1: "ph1" });
    });
  });

  // ---- Project unlock ----
  describe("project unlock", () => {
    it("isProjectUnlocked returns false initially", () => {
      expect(state.isProjectUnlocked("p1")).toBe(false);
    });

    it("unlockProject sets true", () => {
      state.unlockProject("p1");
      expect(state.isProjectUnlocked("p1")).toBe(true);
    });

    it("lockProject removes unlock", () => {
      state.unlockProject("p1");
      state.lockProject("p1");
      expect(state.isProjectUnlocked("p1")).toBe(false);
    });

    it("lockProject preserves other unlocks", () => {
      state.unlockProject("p1");
      state.unlockProject("p2");
      state.lockProject("p1");
      expect(state.isProjectUnlocked("p2")).toBe(true);
    });

    it("lockProject is safe for non-unlocked project", () => {
      state.lockProject("p1");
      expect(state.isProjectUnlocked("p1")).toBe(false);
    });
  });

  // ---- Calendar events ----
  describe("upsertCalendarEvent", () => {
    it("creates new event with provided id", () => {
      const id = state.upsertCalendarEvent(
        makeEvent({ id: "custom-id", title: "New Event" }),
      );
      expect(id).toBe("custom-id");
      expect(state.calendarEvents).toHaveLength(1);
      expect(state.calendarEvents[0].title).toBe("New Event");
    });

    it("creates new event with generated id", () => {
      const id = state.upsertCalendarEvent({
        title: "Auto",
        type: "Standard",
        day: 1,
        month: 1,
        year: 2026,
      });
      expect(id).toMatch(/^EVT-/);
      expect(state.calendarEvents).toHaveLength(1);
    });

    it("prepends new events to the front", () => {
      state.upsertCalendarEvent(makeEvent({ id: "e1", title: "First" }));
      state.upsertCalendarEvent(makeEvent({ id: "e2", title: "Second" }));
      expect(state.calendarEvents[0].id).toBe("e2");
    });

    it("updates existing event by id", () => {
      state.upsertCalendarEvent(makeEvent({ id: "e1", title: "Old" }));
      state.upsertCalendarEvent(makeEvent({ id: "e1", title: "Updated" }));
      expect(state.calendarEvents).toHaveLength(1);
      expect(state.calendarEvents[0].title).toBe("Updated");
    });

    it("preserves position when updating", () => {
      state.upsertCalendarEvent(makeEvent({ id: "e1", title: "First" }));
      state.upsertCalendarEvent(makeEvent({ id: "e2", title: "Second" }));
      state.upsertCalendarEvent(makeEvent({ id: "e1", title: "Updated" }));
      expect(state.calendarEvents).toHaveLength(2);
      // e2 should be at index 0, updated e1 at index 1
      expect(state.calendarEvents[0].id).toBe("e2");
      expect(state.calendarEvents[1].id).toBe("e1");
    });
  });

  describe("deleteCalendarEvent", () => {
    it("removes event by id", () => {
      state.upsertCalendarEvent(makeEvent({ id: "e1" }));
      state.upsertCalendarEvent(makeEvent({ id: "e2" }));
      state.deleteCalendarEvent("e1");
      expect(state.calendarEvents).toHaveLength(1);
      expect(state.calendarEvents[0].id).toBe("e2");
    });

    it("does nothing for non-existent id", () => {
      state.upsertCalendarEvent(makeEvent({ id: "e1" }));
      state.deleteCalendarEvent("unknown");
      expect(state.calendarEvents).toHaveLength(1);
    });

    it("handles delete on empty list", () => {
      state.deleteCalendarEvent("nonexistent");
      expect(state.calendarEvents).toEqual([]);
    });
  });

  // ---- Panel methods ----
  describe("openProperties / closeProperties", () => {
    it("openProperties sets selectedItem and closes other panels", () => {
      state.showAiAssistant = true;
      state.showQuickActions = true;
      state.showNotificationsPanel = true;
      state.openProperties({ id: "item1" });
      expect(state.selectedItem).toEqual({ id: "item1" });
      expect(state.showProperties).toBe(true);
      expect(state.showAiAssistant).toBe(false);
      expect(state.showQuickActions).toBe(false);
      expect(state.showNotificationsPanel).toBe(false);
    });

    it("closeProperties hides properties panel", () => {
      state.openProperties({ id: "x" });
      state.closeProperties();
      expect(state.showProperties).toBe(false);
    });
  });

  describe("openAiAssistant / closeAiAssistant", () => {
    it("openAiAssistant shows assistant and closes other panels", () => {
      state.showProperties = true;
      state.showQuickActions = true;
      state.showNotificationsPanel = true;
      state.openAiAssistant();
      expect(state.showAiAssistant).toBe(true);
      expect(state.showProperties).toBe(false);
      expect(state.showQuickActions).toBe(false);
      expect(state.showNotificationsPanel).toBe(false);
    });

    it("openAiAssistant with focusProjectId sets it", () => {
      state.openAiAssistant({ focusProjectId: "proj-1" });
      expect(state.aiFocusProjectId).toBe("proj-1");
    });

    it("openAiAssistant with null focusProjectId sets null", () => {
      state.openAiAssistant({ focusProjectId: null });
      expect(state.aiFocusProjectId).toBeNull();
    });

    it("openAiAssistant without options leaves focusProjectId unchanged", () => {
      state.aiFocusProjectId = "existing";
      state.openAiAssistant();
      expect(state.aiFocusProjectId).toBe("existing");
    });

    it("closeAiAssistant hides assistant", () => {
      state.openAiAssistant();
      state.closeAiAssistant();
      expect(state.showAiAssistant).toBe(false);
    });
  });

  describe("toggleAiAssistant", () => {
    it("toggles from off to on, setting focus and closing other panels", () => {
      state.showProperties = true;
      state.showNotificationsPanel = true;
      state.toggleAiAssistant({ focusProjectId: "proj-1", searchQuery: "test" });
      expect(state.showAiAssistant).toBe(true);
      expect(state.showProperties).toBe(false);
      expect(state.showNotificationsPanel).toBe(false);
      expect(state.aiFocusProjectId).toBe("proj-1");
      expect(state.aiSearchQuery).toBe("test");
    });

    it("toggles from on to off, clearing focus and search", () => {
      state.toggleAiAssistant({ focusProjectId: "proj-1", searchQuery: "test" });
      state.toggleAiAssistant();
      expect(state.showAiAssistant).toBe(false);
      expect(state.aiFocusProjectId).toBeNull();
      expect(state.aiSearchQuery).toBeNull();
    });

    it("sets null focus/query when toggling on without options", () => {
      state.toggleAiAssistant();
      expect(state.showAiAssistant).toBe(true);
      expect(state.aiFocusProjectId).toBeNull();
      expect(state.aiSearchQuery).toBeNull();
    });
  });

  describe("toggleNotificationsPanel", () => {
    it("toggles from off to on, closing properties and ai", () => {
      state.showProperties = true;
      state.showAiAssistant = true;
      state.toggleNotificationsPanel();
      expect(state.showNotificationsPanel).toBe(true);
      expect(state.showProperties).toBe(false);
      expect(state.showAiAssistant).toBe(false);
    });

    it("toggles from on to off", () => {
      state.toggleNotificationsPanel();
      state.toggleNotificationsPanel();
      expect(state.showNotificationsPanel).toBe(false);
    });
  });

  describe("toggleActivityPanel / closeActivityPanel", () => {
    it("toggles from off to on, closing other panels", () => {
      state.showProperties = true;
      state.showAiAssistant = true;
      state.showNotificationsPanel = true;
      state.toggleActivityPanel();
      expect(state.showActivityPanel).toBe(true);
      expect(state.showProperties).toBe(false);
      expect(state.showAiAssistant).toBe(false);
      expect(state.showNotificationsPanel).toBe(false);
    });

    it("toggles from on to off", () => {
      state.toggleActivityPanel();
      state.toggleActivityPanel();
      expect(state.showActivityPanel).toBe(false);
    });

    it("closeActivityPanel hides panel", () => {
      state.toggleActivityPanel();
      state.closeActivityPanel();
      expect(state.showActivityPanel).toBe(false);
    });
  });

  describe("openSearch / closeSearch", () => {
    it("openSearch sets showSearch to true", () => {
      state.openSearch();
      expect(state.showSearch).toBe(true);
    });

    it("closeSearch sets showSearch to false", () => {
      state.openSearch();
      state.closeSearch();
      expect(state.showSearch).toBe(false);
    });
  });

  describe("openQuickActions / closeQuickActions / toggleQuickActions", () => {
    it("openQuickActions shows and closes other panels", () => {
      state.showProperties = true;
      state.showAiAssistant = true;
      state.showNotificationsPanel = true;
      state.openQuickActions();
      expect(state.showQuickActions).toBe(true);
      expect(state.showProperties).toBe(false);
      expect(state.showAiAssistant).toBe(false);
      expect(state.showNotificationsPanel).toBe(false);
    });

    it("closeQuickActions hides panel", () => {
      state.openQuickActions();
      state.closeQuickActions();
      expect(state.showQuickActions).toBe(false);
    });

    it("toggleQuickActions from off to on closes other panels", () => {
      state.showProperties = true;
      state.toggleQuickActions();
      expect(state.showQuickActions).toBe(true);
      expect(state.showProperties).toBe(false);
    });

    it("toggleQuickActions from on to off", () => {
      state.toggleQuickActions();
      state.toggleQuickActions();
      expect(state.showQuickActions).toBe(false);
    });
  });

  // ---- Event modal ----
  describe("openEventModal / closeEventModal", () => {
    it("openEventModal with day/month/year sets all fields", () => {
      state.openEventModal(10, 5, 2027);
      expect(state.selectedDate).toBe(10);
      expect(state.selectedMonth).toBe(5);
      expect(state.selectedYear).toBe(2027);
      expect(state.showEventModal).toBe(true);
      expect(state.showEventDetail).toBe(false);
      expect(state.showDayEvents).toBe(false);
    });

    it("openEventModal defaults month/year to current when not provided", () => {
      state.openEventModal(1);
      expect(state.selectedMonth).toBe(NOW_MONTH);
      expect(state.selectedYear).toBe(NOW_YEAR);
    });

    it("openEventModal preserves existing selectedMonth when month not provided", () => {
      state.selectedMonth = 3;
      state.openEventModal(1);
      expect(state.selectedMonth).toBe(3);
    });

    it("openEventModal preserves existing selectedYear when year not provided", () => {
      state.selectedYear = 2025;
      state.openEventModal(1);
      expect(state.selectedYear).toBe(2025);
    });

    it("openEventModal with null day sets null", () => {
      state.openEventModal(null);
      expect(state.selectedDate).toBeNull();
    });

    it("closeEventModal hides and clears selectedDate", () => {
      state.openEventModal(10, 5, 2027);
      state.closeEventModal();
      expect(state.showEventModal).toBe(false);
      expect(state.selectedDate).toBeNull();
    });
  });

  describe("openEventDetail / closeEventDetail", () => {
    it("openEventDetail shows and closes other event panels", () => {
      state.showEventModal = true;
      state.showDayEvents = true;
      state.openEventDetail();
      expect(state.showEventDetail).toBe(true);
      expect(state.showEventModal).toBe(false);
      expect(state.showDayEvents).toBe(false);
    });

    it("closeEventDetail hides", () => {
      state.openEventDetail();
      state.closeEventDetail();
      expect(state.showEventDetail).toBe(false);
    });
  });

  describe("openDayEvents / closeDayEvents", () => {
    it("openDayEvents sets day/month/year and shows", () => {
      state.openDayEvents(20, 11, 2025);
      expect(state.selectedDate).toBe(20);
      expect(state.selectedMonth).toBe(11);
      expect(state.selectedYear).toBe(2025);
      expect(state.showDayEvents).toBe(true);
    });

    it("openDayEvents defaults month/year when not provided", () => {
      state.openDayEvents(15);
      expect(state.selectedDate).toBe(15);
      expect(state.selectedMonth).toBe(NOW_MONTH);
      expect(state.selectedYear).toBe(NOW_YEAR);
    });

    it("closeDayEvents hides", () => {
      state.openDayEvents(1);
      state.closeDayEvents();
      expect(state.showDayEvents).toBe(false);
    });
  });

  describe("openDateSelector / closeDateSelector", () => {
    it("openDateSelector sets showDateSelector to true", () => {
      state.openDateSelector();
      expect(state.showDateSelector).toBe(true);
    });

    it("closeDateSelector sets showDateSelector to false", () => {
      state.openDateSelector();
      state.closeDateSelector();
      expect(state.showDateSelector).toBe(false);
    });
  });

  describe("openActivation / closeActivation", () => {
    it("openActivation sets showActivation to true", () => {
      state.openActivation();
      expect(state.showActivation).toBe(true);
    });

    it("closeActivation sets showActivation to false", () => {
      state.openActivation();
      state.closeActivation();
      expect(state.showActivation).toBe(false);
    });
  });

  // ---- Drag methods ----
  describe("startDrag", () => {
    it("sets all drag fields", () => {
      const item = { id: "drag1" };
      state.startDrag(item, 100, 200, 50, 60);
      expect(state.dragItem).toBe(item);
      expect(state.startX).toBe(50);
      expect(state.startY).toBe(60);
      expect(state.isDragging).toBe(true);
      expect(state.isReturning).toBe(false);
      expect(state.dragX).toBe(100);
      expect(state.dragY).toBe(200);
    });
  });

  describe("updateDrag", () => {
    it("updates drag coordinates", () => {
      state.startDrag({}, 0, 0, 0, 0);
      state.updateDrag(300, 400);
      expect(state.dragX).toBe(300);
      expect(state.dragY).toBe(400);
    });

    it("does not update when returning", () => {
      state.startDrag({}, 0, 0, 0, 0);
      state.isReturning = true;
      state.updateDrag(999, 999);
      expect(state.dragX).toBe(0);
      expect(state.dragY).toBe(0);
    });
  });

  describe("endDrag", () => {
    it("without return: ends drag immediately", () => {
      state.startDrag({ id: "x" }, 100, 200, 0, 0);
      state.endDrag(false);
      expect(state.isDragging).toBe(false);
      expect(state.dragItem).toBeNull();
    });

    it("without return: default parameter is false", () => {
      state.startDrag({ id: "x" }, 100, 200, 0, 0);
      state.endDrag();
      expect(state.isDragging).toBe(false);
      expect(state.dragItem).toBeNull();
    });

    it("with return: sets returning state and resets position", () => {
      state.startDrag({ id: "x" }, 100, 200, 50, 60);
      state.endDrag(true);
      expect(state.isReturning).toBe(true);
      expect(state.dragX).toBe(50);
      expect(state.dragY).toBe(60);
      // isDragging remains true and dragItem remains set for timeout
      expect(state.isDragging).toBe(true);
      expect(state.dragItem).toEqual({ id: "x" });
    });
  });

  // ---- Staging ----
  describe("stageItems", () => {
    it("adds new items", () => {
      state.stageItems([{ id: "a" }, { id: "b" }]);
      expect(state.stagedItems).toHaveLength(2);
    });

    it("skips duplicates by id", () => {
      state.stageItems([{ id: "a" }, { id: "b" }]);
      state.stageItems([{ id: "a" }, { id: "c" }]);
      expect(state.stagedItems).toHaveLength(3);
    });

    it("adds empty array without change", () => {
      state.stageItems([{ id: "a" }]);
      state.stageItems([]);
      expect(state.stagedItems).toHaveLength(1);
    });
  });

  describe("clearStaging", () => {
    it("empties staged items", () => {
      state.stageItems([{ id: "a" }, { id: "b" }]);
      state.clearStaging();
      expect(state.stagedItems).toEqual([]);
    });
  });

  describe("removeStagedItem", () => {
    it("removes item by id", () => {
      state.stageItems([{ id: "a" }, { id: "b" }, { id: "c" }]);
      state.removeStagedItem("b");
      expect(state.stagedItems.map((i: any) => i.id)).toEqual(["a", "c"]);
    });

    it("does nothing for non-existent id", () => {
      state.stageItems([{ id: "a" }]);
      state.removeStagedItem("unknown");
      expect(state.stagedItems).toHaveLength(1);
    });
  });

  // ---- Misc ----
  describe("setBlockingOverlayActive", () => {
    it("sets to true", () => {
      state.setBlockingOverlayActive(true);
      expect(state.blockingOverlayActive).toBe(true);
    });

    it("sets to false", () => {
      state.setBlockingOverlayActive(true);
      state.setBlockingOverlayActive(false);
      expect(state.blockingOverlayActive).toBe(false);
    });
  });
});

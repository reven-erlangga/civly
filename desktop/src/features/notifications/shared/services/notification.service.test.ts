import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockUiState, mockNotificationsState, mockPrefsState } = vi.hoisted(() => ({
    mockUiState: {
        notificationsEnabled: true,
        setNotificationPermissionDecision: vi.fn(),
    },
    mockNotificationsState: {
        push: vi.fn(),
    },
    mockPrefsState: {
        getRule: vi.fn(),
    },
}));

vi.mock("$lib/stores/ui/ui.svelte", () => ({ uiState: mockUiState }));
vi.mock("../stores/notifications.store.svelte", () => ({
    notificationsState: mockNotificationsState,
}));
vi.mock("../stores/notification-preferences.store.svelte", () => ({
    notificationPreferencesState: mockPrefsState,
}));

import { canSendDesktop, sendNotification } from "./notification.service";

const item = { id: "n-1", type: "general", title: "T", body: "B", createdAt: 1 };

describe("notification.service", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockNotificationsState.push.mockReturnValue(item);
    });

    it("canSendDesktop is false when notifications are disabled in ui state", async () => {
        mockUiState.notificationsEnabled = false;

        await expect(canSendDesktop()).resolves.toBe(false);
    });

    it("canSendDesktop is false in a browser without the Notification API", async () => {
        mockUiState.notificationsEnabled = true;

        // jsdom has no Notification constructor and no Tauri backend.
        await expect(canSendDesktop()).resolves.toBe(false);
    });

    it("sendNotification returns null when the rule for its type is disabled", async () => {
        mockPrefsState.getRule.mockReturnValue({ enabled: false, desktopEnabled: true });

        const result = await sendNotification({ type: "general", title: "T", body: "B" });

        expect(result).toBeNull();
        expect(mockNotificationsState.push).not.toHaveBeenCalled();
    });

    it("sendNotification records the in-app item and returns it", async () => {
        mockPrefsState.getRule.mockReturnValue(undefined);

        const result = await sendNotification({
            type: "general",
            title: "Backup selesai",
            body: "Isi",
            entityId: "e1",
            entityType: "procurement",
            channels: "in-app",
        });

        expect(mockNotificationsState.push).toHaveBeenCalledWith({
            type: "general",
            title: "Backup selesai",
            body: "Isi",
            entityId: "e1",
            entityType: "procurement",
        });
        expect(result).toEqual(item);
        // channels: "app" → desktop delivery skipped, no permission decision.
        expect(mockUiState.setNotificationPermissionDecision).not.toHaveBeenCalled();
    });
});

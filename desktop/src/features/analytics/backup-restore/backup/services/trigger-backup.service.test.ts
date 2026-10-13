import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockTriggerBackup, mockResolveServerUrl } = vi.hoisted(() => ({
    mockTriggerBackup: vi.fn(),
    mockResolveServerUrl: vi.fn(() => "http://srv:8000"),
}));

vi.mock("../../shared/services/backup-repository.service", () => ({
    triggerBackup: (...args: unknown[]) => mockTriggerBackup(...args),
}));
vi.mock("@shared/utils/server-url.util", () => ({
    resolveServerUrl: () => mockResolveServerUrl(),
}));

import { triggerBackupNow } from "./trigger-backup.service";

describe("trigger-backup.service", () => {
    beforeEach(() => {
        mockTriggerBackup.mockReset();
        mockTriggerBackup.mockResolvedValue({ id: "b1" });
    });

    it("triggers a backup against the resolved server url", async () => {
        const result = await triggerBackupNow();

        expect(mockTriggerBackup).toHaveBeenCalledWith("http://srv:8000");
        expect(result).toEqual({ id: "b1" });
    });
});

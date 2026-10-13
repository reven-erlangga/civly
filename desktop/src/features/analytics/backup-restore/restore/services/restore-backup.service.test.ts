import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockRestoreBackup, mockResolveServerUrl } = vi.hoisted(() => ({
    mockRestoreBackup: vi.fn(),
    mockResolveServerUrl: vi.fn(() => "http://srv:8000"),
}));

vi.mock("../../shared/services/backup-repository.service", () => ({
    restoreBackup: (...args: unknown[]) => mockRestoreBackup(...args),
}));
vi.mock("@shared/utils/server-url.util", () => ({
    resolveServerUrl: () => mockResolveServerUrl(),
}));

import { restoreBackupNow } from "./restore-backup.service";

describe("restore-backup.service", () => {
    beforeEach(() => {
        mockRestoreBackup.mockReset();
        mockRestoreBackup.mockResolvedValue(true);
    });

    it("restores the given snapshot id on the resolved server", async () => {
        await expect(restoreBackupNow("snap-1")).resolves.toBe(true);

        expect(mockRestoreBackup).toHaveBeenCalledWith("http://srv:8000", "snap-1");
    });
});

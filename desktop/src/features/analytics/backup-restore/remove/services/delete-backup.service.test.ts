import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockDeleteBackup, mockResolveServerUrl } = vi.hoisted(() => ({
    mockDeleteBackup: vi.fn(),
    mockResolveServerUrl: vi.fn(() => "http://srv:8000"),
}));

vi.mock("../../shared/services/backup-repository.service", () => ({
    deleteBackup: (...args: unknown[]) => mockDeleteBackup(...args),
}));
vi.mock("@shared/utils/server-url.util", () => ({
    resolveServerUrl: () => mockResolveServerUrl(),
}));

import { deleteBackupNow } from "./delete-backup.service";

describe("delete-backup.service", () => {
    beforeEach(() => {
        mockDeleteBackup.mockReset();
        mockDeleteBackup.mockResolvedValue(true);
    });

    it("deletes the given snapshot id on the resolved server", async () => {
        await expect(deleteBackupNow("snap-1")).resolves.toBe(true);

        expect(mockDeleteBackup).toHaveBeenCalledWith("http://srv:8000", "snap-1");
    });
});

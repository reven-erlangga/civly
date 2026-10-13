import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockDeleteProcurement, mockResolveServerUrl } = vi.hoisted(() => ({
    mockDeleteProcurement: vi.fn(),
    mockResolveServerUrl: vi.fn(() => "http://srv:8000"),
}));

vi.mock("../../shared/services/procurement-repository.service", () => ({
    deleteProcurement: (...args: unknown[]) => mockDeleteProcurement(...args),
}));
vi.mock("@shared/utils/server-url.util", () => ({
    resolveServerUrl: () => mockResolveServerUrl(),
}));

import { deleteProcurementRemote } from "./remove-procurement.service";

describe("remove-procurement.service", () => {
    beforeEach(() => {
        mockDeleteProcurement.mockReset();
        mockDeleteProcurement.mockResolvedValue(true);
    });

    it("delegates deletion to the repository with the resolved server url", async () => {
        await expect(deleteProcurementRemote("proc-1")).resolves.toBe(true);

        expect(mockDeleteProcurement).toHaveBeenCalledWith("http://srv:8000", "proc-1");
    });
});

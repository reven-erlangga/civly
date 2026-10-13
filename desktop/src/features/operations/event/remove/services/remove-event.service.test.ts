import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockDeleteEvent, mockResolveServerUrl } = vi.hoisted(() => ({
    mockDeleteEvent: vi.fn(),
    mockResolveServerUrl: vi.fn(() => "http://srv:8000"),
}));

vi.mock("../../shared/services/event-repository.service", () => ({
    deleteEvent: (...args: unknown[]) => mockDeleteEvent(...args),
}));
vi.mock("@shared/utils/server-url.util", () => ({
    resolveServerUrl: () => mockResolveServerUrl(),
}));

import { deleteEventRemote } from "./remove-event.service";

describe("remove-event.service", () => {
    beforeEach(() => {
        mockDeleteEvent.mockReset();
        mockDeleteEvent.mockResolvedValue(true);
    });

    it("delegates deletion to the repository with the resolved server url", async () => {
        await expect(deleteEventRemote("evt-1")).resolves.toBe(true);

        expect(mockDeleteEvent).toHaveBeenCalledWith("http://srv:8000", "evt-1");
    });
});

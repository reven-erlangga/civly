import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockDeleteTicketRemote = vi.fn();

vi.mock("../services/remove-ticket.service", () => ({
  deleteTicketRemote: (...args: any[]) => mockDeleteTicketRemote(...args),
}));

import {
  removeTarget,
  removeOpen,
  removeDeleting,
  removeError,
  openConfirmDelete,
  closeConfirmDelete,
  confirmDelete,
  _resetRemoveTicketStore,
} from "./remove-ticket.stores";

function makeTicket(overrides: Record<string, unknown> = {}) {
  return {
    id: "t1",
    title: "Test Ticket",
    description: "A ticket",
    status: "OPEN",
    priority: "MEDIUM",
    ...overrides,
  };
}

describe("RemoveTicketStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetRemoveTicketStore();
  });

  it("initializes closed with no target", () => {
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
    expect(get(removeDeleting)).toBe(false);
    expect(get(removeError)).toBe("");
  });

  it("openConfirmDelete sets target and clears stale error", () => {
    openConfirmDelete(makeTicket() as any);
    expect(get(removeOpen)).toBe(true);
    expect(get(removeTarget)?.id).toBe("t1");
    expect(get(removeError)).toBe("");
  });

  it("closeConfirmDelete resets state", () => {
    openConfirmDelete(makeTicket() as any);
    closeConfirmDelete();
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
  });

  it("confirmDelete returns false without a target", async () => {
    expect(await confirmDelete()).toBe(false);
    expect(mockDeleteTicketRemote).not.toHaveBeenCalled();
  });

  it("confirmDelete resets state and returns true on success", async () => {
    mockDeleteTicketRemote.mockResolvedValue(true);
    openConfirmDelete(makeTicket() as any);
    const result = await confirmDelete();
    expect(result).toBe(true);
    expect(mockDeleteTicketRemote).toHaveBeenCalledWith("t1");
    expect(get(removeOpen)).toBe(false);
    expect(get(removeTarget)).toBeNull();
    expect(get(removeDeleting)).toBe(false);
  });

  it("confirmDelete sets inline error and returns false on failure", async () => {
    mockDeleteTicketRemote.mockRejectedValue(new Error("Delete failed"));
    openConfirmDelete(makeTicket() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(removeError)).toBe("Delete failed");
    expect(get(removeOpen)).toBe(true);
    expect(get(removeDeleting)).toBe(false);
  });

  it("confirmDelete uses fallback message when error has no message", async () => {
    mockDeleteTicketRemote.mockRejectedValue({});
    openConfirmDelete(makeTicket() as any);
    const result = await confirmDelete();
    expect(result).toBe(false);
    expect(get(removeError)).toBe("Gagal menghapus ticket.");
  });
});

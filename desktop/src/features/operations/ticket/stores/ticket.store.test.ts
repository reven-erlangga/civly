import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockFetchTickets = vi.fn();
const mockFetchTicketDetail = vi.fn();
const mockDeleteTicket = vi.fn();

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: { serverUrl: "http://test:8000" },
}));
vi.mock("../services/ticket-repository.service", () => ({
  fetchTickets: (...args: any[]) => mockFetchTickets(...args),
  fetchTicketDetail: (...args: any[]) => mockFetchTicketDetail(...args),
  deleteTicket: (...args: any[]) => mockDeleteTicket(...args),
}));

import { createTicketStore, getPriorityColor } from "./ticket.stores";
import { FormStatus } from "@shared/type/response.type";
import type { Ticket } from "../types/ticket.type";

function makeTicket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: "t1",
    title: "Test Ticket",
    description: "A test ticket description",
    status: "OPEN",
    priority: "MEDIUM",
    ...overrides,
  };
}

describe("TicketStore", () => {
  let store: ReturnType<typeof createTicketStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    store = createTicketStore();
  });

  describe("initialization", () => {
    it("initializes with list view", () => {
      expect(get(store.view)).toBe("list");
    });
    it("initializes with empty tickets", () => {
      expect(get(store.tickets)).toEqual([]);
    });
    it("initializes with selectedTicket null", () => {
      expect(get(store.selectedTicket)).toBeNull();
    });
    it("initializes with empty search query", () => {
      expect(get(store.searchQuery)).toBe("");
    });
    it("initializes with selectedStatus All", () => {
      expect(get(store.selectedStatus)).toBe("All");
    });
    it("initializes with selectedPriority All", () => {
      expect(get(store.selectedPriority)).toBe("All");
    });
    it("initializes with showModal false", () => {
      expect(get(store.showModal)).toBe(false);
    });
    it("initializes with showDetailModal false", () => {
      expect(get(store.showDetailModal)).toBe(false);
    });
    it("initializes with loading false", () => {
      expect(get(store.isLoading)).toBe(false);
    });
    it("initializes with idle status", () => {
      expect(get(store.status)).toBe(FormStatus.idle);
    });
    it("initializes with empty message", () => {
      expect(get(store.message)).toBe("");
    });
    it("creates a fresh store instance", () => {
      const store2 = createTicketStore();
      expect(store).not.toBe(store2);
    });
  });

  describe("setView", () => {
    it("sets view to detail", () => {
      store.setView("detail");
      expect(get(store.view)).toBe("detail");
    });
    it("sets view back to list", () => {
      store.setView("detail");
      store.setView("list");
      expect(get(store.view)).toBe("list");
    });
  });

  describe("setSearchQuery", () => {
    it("updates the search query", () => {
      store.setSearchQuery("urgent");
      expect(get(store.searchQuery)).toBe("urgent");
    });
    it("sets empty search query", () => {
      store.setSearchQuery("");
      expect(get(store.searchQuery)).toBe("");
    });
  });

  describe("setSelectedStatus", () => {
    it("updates the selected status", () => {
      store.setSelectedStatus("OPEN");
      expect(get(store.selectedStatus)).toBe("OPEN");
    });
    it("resets to All", () => {
      store.setSelectedStatus("All");
      expect(get(store.selectedStatus)).toBe("All");
    });
  });

  describe("setSelectedPriority", () => {
    it("updates the selected priority and triggers loadTickets", async () => {
      mockFetchTickets.mockResolvedValue([]);
      store.setSelectedPriority("HIGH");
      expect(get(store.selectedPriority)).toBe("HIGH");
      await vi.waitFor(() => {
        expect(mockFetchTickets).toHaveBeenCalled();
      });
    });
  });

  describe("openModal / closeModal", () => {
    it("openModal sets showModal to true", () => {
      store.openModal();
      expect(get(store.showModal)).toBe(true);
    });
    it("closeModal sets showModal to false", () => {
      store.openModal();
      store.closeModal();
      expect(get(store.showModal)).toBe(false);
    });
  });

  describe("openCreate", () => {
    it("opens the modal (showModal true)", () => {
      store.openCreate();
      expect(get(store.showModal)).toBe(true);
    });
  });

  describe("openEdit", () => {
    it("opens the modal (showModal true)", () => {
      store.openEdit(makeTicket());
      expect(get(store.showModal)).toBe(true);
    });
  });

  describe("closeDetailModal", () => {
    it("sets showDetailModal to false", () => {
      store.openDetail("t1");
      store.closeDetailModal();
      expect(get(store.showDetailModal)).toBe(false);
    });
  });

  describe("openDetail", () => {
    it("sets loading state then loads ticket detail on success", async () => {
      const ticket = makeTicket({ id: "t1", title: "Detail Ticket" });
      mockFetchTicketDetail.mockResolvedValue(ticket);

      const promise = store.openDetail("t1");
      expect(get(store.isLoading)).toBe(true);
      expect(get(store.status)).toBe(FormStatus.loading);

      await promise;
      expect(mockFetchTicketDetail).toHaveBeenCalledWith("http://test:8000", "t1");
      expect(get(store.selectedTicket)).toEqual(ticket);
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);
    });

    it("sets error state on fetch failure", async () => {
      const err = new Error("Network error");
      mockFetchTicketDetail.mockRejectedValue(err);

      await store.openDetail("t1");
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Network error");
      expect(get(store.isLoading)).toBe(false);
    });

    it("uses default error message when no message on detail fetch failure", async () => {
      mockFetchTicketDetail.mockRejectedValue({});

      await store.openDetail("t1");
      expect(get(store.message)).toBe("Gagal memuat detail ticket.");
    });

    it("sets showDetailModal to true when opening", () => {
      mockFetchTicketDetail.mockResolvedValue(makeTicket());
      store.openDetail("t1");
      expect(get(store.showDetailModal)).toBe(true);
    });
  });

  describe("loadTickets", () => {
    it("sets loading state, fetches tickets, and updates data on success", async () => {
      const tickets = [makeTicket({ id: "t1" }), makeTicket({ id: "t2" })];
      mockFetchTickets.mockResolvedValue(tickets);

      const promise = store.loadTickets();
      expect(get(store.isLoading)).toBe(true);
      expect(get(store.status)).toBe(FormStatus.loading);

      await promise;
      expect(mockFetchTickets).toHaveBeenCalledWith("http://test:8000", "All", "All");
      expect(get(store.tickets)).toEqual(tickets);
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.success);
      expect(get(store.message)).toBe("");
    });

    it("passes current status and priority filters to fetchTickets", async () => {
      mockFetchTickets.mockResolvedValue([]);
      store.setSelectedStatus("IN_PROGRESS");
      await store.loadTickets();
      expect(mockFetchTickets).toHaveBeenCalledWith("http://test:8000", "IN_PROGRESS", "All");
    });

    it("sets error state on fetch failure", async () => {
      const err = new Error("Server unreachable");
      mockFetchTickets.mockRejectedValue(err);

      await store.loadTickets();
      expect(get(store.status)).toBe(FormStatus.error);
      expect(get(store.message)).toBe("Server unreachable");
      expect(get(store.isLoading)).toBe(false);
    });

    it("uses default error message when no message", async () => {
      mockFetchTickets.mockRejectedValue({});

      await store.loadTickets();
      expect(get(store.message)).toBe("Gagal memuat ticket.");
    });
  });

  describe("goBack", () => {
    it("resets view to list, clears selectedTicket, and reloads tickets", async () => {
      mockFetchTickets.mockResolvedValue([]);
      store.setView("detail");
      // Set a selected ticket first
      mockFetchTicketDetail.mockResolvedValue(makeTicket());
      await store.openDetail("t1");

      await store.goBack();
      expect(get(store.view)).toBe("list");
      expect(get(store.selectedTicket)).toBeNull();
      expect(mockFetchTickets).toHaveBeenCalled();
    });
  });

  describe("addTicket", () => {
    it("prepends a ticket to the data array", () => {
      const ticket1 = makeTicket({ id: "t1" });
      const ticket2 = makeTicket({ id: "t2" });
      store.addTicket(ticket1);
      store.addTicket(ticket2);
      expect(get(store.tickets)).toEqual([ticket2, ticket1]);
    });
  });

  describe("updateTicket", () => {
    it("replaces a ticket with matching id", () => {
      const original = makeTicket({ id: "t1", title: "Original" });
      const updated = makeTicket({ id: "t1", title: "Updated" });
      store.addTicket(original);
      store.updateTicket(updated);
      expect(get(store.tickets)).toEqual([updated]);
    });

    it("does not modify array if id does not match", () => {
      const original = makeTicket({ id: "t1", title: "Original" });
      const other = makeTicket({ id: "t2", title: "Other" });
      store.addTicket(original);
      store.updateTicket(other);
      expect(get(store.tickets)).toEqual([original]);
    });
  });

  describe("deleteTicket", () => {
    beforeEach(() => {
      // Mock window.confirm to return true by default
      vi.stubGlobal("window", {
        ...window,
        confirm: vi.fn(() => true),
      });
      mockDeleteTicket.mockResolvedValue(true);
    });

    it("confirms then deletes a ticket by id on success", async () => {
      const ticket = makeTicket({ id: "t1" });
      store.addTicket(ticket);
      expect(get(store.tickets)).toHaveLength(1);

      await store.deleteTicket("t1");
      expect(window.confirm).toHaveBeenCalledWith("Apakah Anda yakin ingin menghapus ticket ini?");
      expect(mockDeleteTicket).toHaveBeenCalledWith("http://test:8000", "t1");
      expect(get(store.tickets)).toHaveLength(0);
    });

    it("does not delete if confirm returns false", async () => {
      vi.stubGlobal("window", {
        ...window,
        confirm: vi.fn(() => false),
      } as any);
      const ticket = makeTicket({ id: "t1" });
      store.addTicket(ticket);

      await store.deleteTicket("t1");
      expect(window.confirm).toHaveBeenCalled();
      expect(mockDeleteTicket).not.toHaveBeenCalled();
      expect(get(store.tickets)).toHaveLength(1);
    });

    it("shows alert on delete failure", async () => {
      const alertMock = vi.fn();
      vi.stubGlobal("alert", alertMock);
      mockDeleteTicket.mockRejectedValue(new Error("Delete failed"));

      store.addTicket(makeTicket({ id: "t1" }));
      await store.deleteTicket("t1");
      expect(alertMock).toHaveBeenCalledWith("Delete failed");
    });

    it("uses default error message on delete failure", async () => {
      const alertMock = vi.fn();
      vi.stubGlobal("alert", alertMock);
      mockDeleteTicket.mockRejectedValue({});

      store.addTicket(makeTicket({ id: "t1" }));
      await store.deleteTicket("t1");
      expect(alertMock).toHaveBeenCalledWith("Gagal menghapus ticket.");
    });
  });

  describe("reset", () => {
    it("resets the store to initial state", () => {
      store.addTicket(makeTicket());
      store.setSearchQuery("test");
      store.setSelectedStatus("OPEN");
      store.openModal();
      store.setView("detail");
      store.reset();

      expect(get(store.tickets)).toEqual([]);
      expect(get(store.searchQuery)).toBe("");
      expect(get(store.selectedStatus)).toBe("All");
      expect(get(store.showModal)).toBe(false);
      expect(get(store.view)).toBe("list");
      expect(get(store.selectedTicket)).toBeNull();
      expect(get(store.isLoading)).toBe(false);
    });
  });

  describe("clear", () => {
    it("clears tickets, selectedTicket, and resets meta", () => {
      store.addTicket(makeTicket());
      store.openDetail("t1");
      store.clear();

      expect(get(store.tickets)).toEqual([]);
      expect(get(store.selectedTicket)).toBeNull();
      expect(get(store.isLoading)).toBe(false);
      expect(get(store.status)).toBe(FormStatus.idle);
      expect(get(store.message)).toBe("");
    });
  });

  describe("filteredTickets", () => {
    const tickets = [
      makeTicket({ id: "t1", title: "Bug Fix", description: "Fix the login bug", status: "OPEN", priority: "HIGH" }),
      makeTicket({ id: "t2", title: "Add Feature", description: "New feature request", status: "IN_PROGRESS", priority: "MEDIUM" }),
      makeTicket({ id: "t3", title: "Documentation", description: undefined, status: "CLOSED", priority: "LOW" }),
    ];

    beforeEach(() => {
      tickets.forEach((t) => store.addTicket(t));
    });

    it("returns all tickets with default filters", () => {
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(3);
    });

    it("filters by search query matching title", () => {
      store.setSearchQuery("bug");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("t1");
    });

    it("filters by search query matching description", () => {
      store.setSearchQuery("feature");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("t2");
    });

    it("filters by search query matching id", () => {
      store.setSearchQuery("t3");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("t3");
    });

    it("filters by status", () => {
      store.setSelectedStatus("OPEN");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("t1");
    });

    it("filters by priority", () => {
      store.setSelectedPriority("MEDIUM");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("t2");
    });

    it("combines search and status filter", () => {
      store.setSearchQuery("feature");
      store.setSelectedStatus("IN_PROGRESS");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("t2");
    });

    it("combines status and priority filter", () => {
      store.setSelectedStatus("IN_PROGRESS");
      store.setSelectedPriority("HIGH");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(0);
    });

    it("returns empty array when no tickets match", () => {
      store.setSearchQuery("nonexistent");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(0);
    });

    it("is case insensitive for search query", () => {
      store.setSearchQuery("BUG");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("t1");
    });

    it("handles undefined description gracefully in search", () => {
      store.setSearchQuery("documentation");
      const result = get(store.filteredTickets);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("t3");
    });
  });

  describe("getPriorityColor", () => {
    it("returns red for High priority", () => {
      expect(getPriorityColor("High")).toBe("#ff453a");
    });
    it("returns orange for Medium priority", () => {
      expect(getPriorityColor("Medium")).toBe("#ff9f0a");
    });
    it("returns green for Low priority", () => {
      expect(getPriorityColor("Low")).toBe("#30d158");
    });
    it("returns green for unknown priority", () => {
      expect(getPriorityColor("Unknown")).toBe("#30d158");
    });
  });

  describe("edge cases", () => {
    it("handles fetchTickets returning empty array", async () => {
      mockFetchTickets.mockResolvedValue([]);
      await store.loadTickets();
      expect(get(store.tickets)).toEqual([]);
      expect(get(store.status)).toBe(FormStatus.success);
    });

    it("handles openDetail with empty id", async () => {
      const err = new Error("URL Server dan ID Tiket wajib diisi.");
      mockFetchTicketDetail.mockRejectedValue(err);
      await store.openDetail("");
      expect(get(store.status)).toBe(FormStatus.error);
    });

    it("addTicket with undefined fields still works", () => {
      const partial = makeTicket({ description: undefined });
      store.addTicket(partial);
      expect(get(store.tickets)).toHaveLength(1);
    });

    it("filteredTickets with All status and All priority returns all tickets", () => {
      const tickets = [
        makeTicket({ id: "t1", title: "A" }),
        makeTicket({ id: "t2", title: "B" }),
      ];
      tickets.forEach((t) => store.addTicket(t));
      expect(get(store.filteredTickets)).toHaveLength(2);
    });
  });
});

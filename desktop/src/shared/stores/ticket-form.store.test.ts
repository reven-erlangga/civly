import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";
import { createTicketFormStore } from "./ticket-form.stores";
import { FormStatus } from "@shared/type/response.type";
import type { Ticket, TicketFormData } from "../../features/operations/ticket/shared/types/ticket.type";

// ---------------------------------------------------------------------------
// Mocks — vi.mock factories are hoisted so use vi.hoisted for references
// ---------------------------------------------------------------------------

const mockCreateTicket = vi.hoisted(() => vi.fn());
const mockUpdateTicket = vi.hoisted(() => vi.fn());

vi.mock("../../features/operations/ticket/shared/services/ticket-repository.service", () => ({
    createTicket: mockCreateTicket,
    updateTicket: mockUpdateTicket,
}));

/** Mutable object so tests can change `serverUrl` between runs. */
const mockUiState = vi.hoisted((): { serverUrl: string } => ({
    serverUrl: "http://test:8000/graphql",
}));

vi.mock("$lib/stores/ui.svelte", () => ({
    uiState: mockUiState,
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createMockTicketStore() {
    return {
        addTicket: vi.fn(),
        updateTicket: vi.fn(),
        goBack: vi.fn(),
    };
}

const defaultTicket: Ticket = {
    id: "ticket-1",
    title: "Test Ticket",
    description: "Test Description",
    status: "OPEN",
    priority: "MEDIUM",
};

const ticketWithoutDesc: Ticket = {
    id: "ticket-2",
    title: "No Desc",
    status: "IN_PROGRESS",
    priority: "LOW",
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("createTicketFormStore", () => {
    let ticketStore: ReturnType<typeof createMockTicketStore>;

    beforeEach(() => {
        ticketStore = createMockTicketStore();
        mockUiState.serverUrl = "http://test:8000/graphql";
        vi.clearAllMocks();
    });

    // ── Initial state ────────────────────────────────────────────────────

    describe("initial state", () => {
        it("has empty title, description, OPEN status, and undefined priority", () => {
            const store = createTicketFormStore(ticketStore);
            const data = get(store.data);
            expect(data.title).toBe("");
            expect(data.description).toBe("");
            expect(data.status).toBe("OPEN");
            expect(data.priority).toBeUndefined();
        });

        it("has editingTicket = null", () => {
            const store = createTicketFormStore(ticketStore);
            expect(get(store.editingTicket)).toBeNull();
        });

        it("has idle status, loading = false, and empty message", () => {
            const store = createTicketFormStore(ticketStore);
            expect(get(store.status)).toBe(FormStatus.idle);
            expect(get(store.isLoading)).toBe(false);
            expect(get(store.message)).toBe("");
        });
    });

    // ── startCreate ──────────────────────────────────────────────────────

    describe("startCreate", () => {
        it("resets form data to initial values", () => {
            const store = createTicketFormStore(ticketStore);
            store.data.set({
                title: "foo",
                description: "bar",
                status: "IN_PROGRESS",
                priority: "HIGH",
            });
            store.startCreate();

            const data = get(store.data);
            expect(data.title).toBe("");
            expect(data.description).toBe("");
            expect(data.status).toBe("OPEN");
            expect(data.priority).toBeUndefined();
        });

        it("clears editingTicket", () => {
            const store = createTicketFormStore(ticketStore);
            store.startEdit(defaultTicket);
            expect(get(store.editingTicket)).toEqual(defaultTicket);

            store.startCreate();
            expect(get(store.editingTicket)).toBeNull();
        });

        it("resets meta to idle", () => {
            const store = createTicketFormStore(ticketStore);
            // Trigger an error first
            store.data.set({
                title: "",
                description: "",
                status: "OPEN",
                priority: undefined,
            });
            store.submitForm();
            expect(get(store.status)).toBe(FormStatus.error);

            store.startCreate();
            expect(get(store.status)).toBe(FormStatus.idle);
            expect(get(store.message)).toBe("");
        });
    });

    // ── startEdit ────────────────────────────────────────────────────────

    describe("startEdit", () => {
        it("fills data from the given ticket", () => {
            const store = createTicketFormStore(ticketStore);
            store.startEdit(defaultTicket);

            const data = get(store.data);
            expect(data.title).toBe("Test Ticket");
            expect(data.description).toBe("Test Description");
            expect(data.status).toBe("OPEN");
            expect(data.priority).toBe("MEDIUM");
        });

        it("sets editingTicket", () => {
            const store = createTicketFormStore(ticketStore);
            store.startEdit(defaultTicket);
            expect(get(store.editingTicket)).toEqual(defaultTicket);
        });

        it("resets meta to idle", () => {
            const store = createTicketFormStore(ticketStore);
            // Trigger an error first
            store.data.set({
                title: "",
                description: "",
                status: "OPEN",
                priority: undefined,
            });
            store.submitForm();
            expect(get(store.status)).toBe(FormStatus.error);

            store.startEdit(defaultTicket);
            expect(get(store.status)).toBe(FormStatus.idle);
            expect(get(store.message)).toBe("");
        });

        it("defaults description to empty string when ticket has none", () => {
            const store = createTicketFormStore(ticketStore);
            store.startEdit(ticketWithoutDesc);

            const data = get(store.data);
            expect(data.title).toBe("No Desc");
            expect(data.description).toBe("");
            expect(data.status).toBe("IN_PROGRESS");
            expect(data.priority).toBe("LOW");
        });
    });

    // ── data helpers (set / update) ──────────────────────────────────────

    describe("data helpers", () => {
        it("data.set replaces the entire form data", () => {
            const store = createTicketFormStore(ticketStore);
            const newData: TicketFormData = {
                title: "Replaced",
                description: "Replaced desc",
                status: "IN_PROGRESS",
                priority: "HIGH",
            };
            store.data.set(newData);
            expect(get(store.data)).toEqual(newData);
        });

        it("data.update mutates form data via a function", () => {
            const store = createTicketFormStore(ticketStore);
            store.data.update((d: TicketFormData) => ({ ...d, title: "Mutated" }));
            expect(get(store.data).title).toBe("Mutated");
        });
    });

    // ── submitForm – create mode ─────────────────────────────────────────

    describe("submitForm – create mode", () => {
        it("returns false and sets error when title is empty", async () => {
            const store = createTicketFormStore(ticketStore);
            store.data.set({
                title: "",
                description: "",
                status: "OPEN",
                priority: undefined,
            });

            const result = await store.submitForm();

            expect(result).toBe(false);
            expect(get(store.status)).toBe(FormStatus.error);
            expect(get(store.message)).toBe("Judul ticket tidak boleh kosong.");
            expect(mockCreateTicket).not.toHaveBeenCalled();
        });

        it("returns false and sets error when title is only whitespace", async () => {
            const store = createTicketFormStore(ticketStore);
            store.data.set({
                title: "   ",
                description: "",
                status: "OPEN",
                priority: undefined,
            });

            const result = await store.submitForm();

            expect(result).toBe(false);
            expect(get(store.status)).toBe(FormStatus.error);
            expect(mockCreateTicket).not.toHaveBeenCalled();
        });

        it("calls createTicket and adds ticket to store on success", async () => {
            const newTicket: Ticket = {
                id: "new-1",
                title: "New Ticket",
                status: "OPEN",
                priority: "LOW",
            };
            mockCreateTicket.mockResolvedValue(newTicket);

            const store = createTicketFormStore(ticketStore);
            store.data.set({
                title: "New Ticket",
                description: "New desc",
                status: "OPEN",
                priority: "LOW",
            });

            const result = await store.submitForm();

            expect(result).toBe(true);
            expect(mockCreateTicket).toHaveBeenCalledTimes(1);
            expect(mockCreateTicket).toHaveBeenCalledWith(
                "http://test:8000/graphql",
                {
                    title: "New Ticket",
                    description: "New desc",
                    status: "OPEN",
                    priority: "LOW",
                },
            );
            expect(ticketStore.addTicket).toHaveBeenCalledWith(newTicket);
            expect(ticketStore.goBack).toHaveBeenCalledTimes(1);
        });

        it("sets loading state while the request is in flight", async () => {
            let resolvePromise!: (t: Ticket) => void;
            mockCreateTicket.mockImplementation(
                () => new Promise<Ticket>((resolve) => {
                    resolvePromise = resolve;
                }),
            );

            const store = createTicketFormStore(ticketStore);
            store.data.set({
                title: "New",
                description: "",
                status: "OPEN",
                priority: undefined,
            });

            const promise = store.submitForm();

            // Verify loading state is reflected synchronously after the
            // microtask that updates the store inside submitForm settles.
            await vi.waitFor(() => {
                expect(get(store.status)).toBe(FormStatus.loading);
                expect(get(store.isLoading)).toBe(true);
            });

            resolvePromise({ id: "new-1", title: "New", status: "OPEN", priority: "LOW" });
            await promise;
        });

        it("handles API error and sets error status", async () => {
            mockCreateTicket.mockRejectedValue(new Error("Network error"));

            const store = createTicketFormStore(ticketStore);
            store.data.set({
                title: "New",
                description: "",
                status: "OPEN",
                priority: undefined,
            });

            const result = await store.submitForm();

            expect(result).toBe(false);
            expect(get(store.status)).toBe(FormStatus.error);
            expect(get(store.message)).toBe("Network error");
            expect(get(store.isLoading)).toBe(false);
            expect(ticketStore.addTicket).not.toHaveBeenCalled();
            expect(ticketStore.goBack).not.toHaveBeenCalled();
        });

        it("falls back to default server URL when uiState.serverUrl is empty", async () => {
            mockUiState.serverUrl = "";
            mockCreateTicket.mockResolvedValue({
                id: "new-2",
                title: "Fallback",
                status: "OPEN",
                priority: undefined,
            });

            const store = createTicketFormStore(ticketStore);
            store.data.set({
                title: "Fallback",
                description: "",
                status: "OPEN",
                priority: undefined,
            });

            await store.submitForm();

            expect(mockCreateTicket).toHaveBeenCalledWith(
                "http://127.0.0.1:8080/graphql",
                expect.any(Object),
            );
        });
    });

    // ── submitForm – edit mode ───────────────────────────────────────────

    describe("submitForm – edit mode", () => {
        it("calls updateTicket and updates store on success", async () => {
            const updatedTicket = { ...defaultTicket, title: "Updated Title" };
            mockUpdateTicket.mockResolvedValue(updatedTicket);

            const store = createTicketFormStore(ticketStore);
            store.startEdit(defaultTicket);
            store.data.update((d: TicketFormData) => ({ ...d, title: "Updated Title" }));

            const result = await store.submitForm();

            expect(result).toBe(true);
            expect(mockUpdateTicket).toHaveBeenCalledTimes(1);
            expect(mockUpdateTicket).toHaveBeenCalledWith(
                "http://test:8000/graphql",
                "ticket-1",
                {
                    title: "Updated Title",
                    description: "Test Description",
                    status: "OPEN",
                    priority: "MEDIUM",
                },
            );
            expect(ticketStore.updateTicket).toHaveBeenCalledWith(updatedTicket);
            expect(ticketStore.goBack).toHaveBeenCalledTimes(1);
        });

        it("handles update error and sets error status", async () => {
            mockUpdateTicket.mockRejectedValue(new Error("Update failed"));

            const store = createTicketFormStore(ticketStore);
            store.startEdit(defaultTicket);

            const result = await store.submitForm();

            expect(result).toBe(false);
            expect(get(store.status)).toBe(FormStatus.error);
            expect(get(store.message)).toBe("Update failed");
            expect(get(store.isLoading)).toBe(false);
            expect(ticketStore.updateTicket).not.toHaveBeenCalled();
            expect(ticketStore.goBack).not.toHaveBeenCalled();
        });

        it("falls back to default server URL when uiState.serverUrl is empty", async () => {
            mockUiState.serverUrl = "";
            mockUpdateTicket.mockResolvedValue(defaultTicket);

            const store = createTicketFormStore(ticketStore);
            store.startEdit(defaultTicket);

            await store.submitForm();

            expect(mockUpdateTicket).toHaveBeenCalledWith(
                "http://127.0.0.1:8080/graphql",
                expect.any(String),
                expect.any(Object),
            );
        });
    });

    // ── Error object without .message ────────────────────────────────────

    describe("error handling edge cases", () => {
        it("uses default error message when caught error has no message", async () => {
            mockCreateTicket.mockRejectedValue(42); // not an Error

            const store = createTicketFormStore(ticketStore);
            store.data.set({
                title: "Err",
                description: "",
                status: "OPEN",
                priority: undefined,
            });

            const result = await store.submitForm();

            expect(result).toBe(false);
            expect(get(store.status)).toBe(FormStatus.error);
            // The catch block reads error.message; for 42 that is undefined,
            // so the fallback "Gagal memproses ticket." is used.
            expect(get(store.message)).toBe("Gagal memproses ticket.");
        });
    });
});

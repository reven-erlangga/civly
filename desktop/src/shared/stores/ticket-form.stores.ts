import { writable, get, derived } from "svelte/store";
import type { Ticket, TicketFormState } from "../../features/operations/ticket/shared/types/ticket.type";
import { createTicket } from "../../features/operations/ticket/shared/services/ticket-repository.service";
import { uiState } from "$lib/stores/ui.svelte";
import { FormStatus } from "@shared/type/response.type";

const initialState: TicketFormState = {
    editingTicket: null,
    data: {
        title: "",
        description: "",
        status: "OPEN",
        priority: undefined
    },
    meta: {
        loading: false,
        message: "",
        status: FormStatus.idle
    }
};

export function createTicketFormStore(ticketStore: any) {
    const state = writable<TicketFormState>({ ...initialState });

    const data = {
        subscribe: derived(state, ($state) => $state.data).subscribe,
        set: (val: any) => state.update((curr) => ({ ...curr, data: val })),
        update: (fn: any) => state.update((curr) => ({ ...curr, data: fn(curr.data) }))
    };

    const editingTicket = derived(state, ($state) => $state.editingTicket);
    const isLoading = derived(state, ($state) => $state.meta.loading);
    const status = derived(state, ($state) => $state.meta.status);
    const message = derived(state, ($state) => $state.meta.message);

    function startCreate() {
        state.set({
            editingTicket: null,
            data: {
                title: "",
                description: "",
                status: "OPEN",
                priority: undefined
            },
            meta: {
                loading: false,
                message: "",
                status: FormStatus.idle
            }
        });
    }

    function startEdit(ticket: Ticket) {
        state.set({
            editingTicket: ticket,
            data: {
                title: ticket.title,
                description: ticket.description || "",
                status: ticket.status,
                priority: ticket.priority
            },
            meta: {
                loading: false,
                message: "",
                status: FormStatus.idle
            }
        });
    }

    async function submitForm(): Promise<boolean> {
        const current = get(state);
        if (!current.data.title.trim()) {
            state.update((curr) => ({
                ...curr,
                meta: {
                    ...curr.meta,
                    status: FormStatus.error,
                    message: "Judul ticket tidak boleh kosong."
                }
            }));
            return false;
        }

        state.update((curr) => ({
            ...curr,
            meta: {
                ...curr.meta,
                loading: true,
                status: FormStatus.loading
            }
        }));

        try {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            
            if (current.editingTicket) {
                const updated = await import("../../features/operations/ticket/shared/services/ticket-repository.service").then(m => m.updateTicket(serverUrl, current.editingTicket!.id, {
                    title: current.data.title,
                    description: current.data.description,
                    status: current.data.status,
                    priority: current.data.priority
                }));
                ticketStore.updateTicket({
                    ...current.editingTicket,
                    ...updated
                });
                ticketStore.goBack();
                return true;
            } else {
                const newTicket = await createTicket(serverUrl, {
                    title: current.data.title,
                    description: current.data.description,
                    status: current.data.status,
                    priority: current.data.priority
                });

                // Add to the main store list
                ticketStore.addTicket(newTicket);
                ticketStore.goBack();
                return true;
            }
        } catch (error: any) {
            state.update((curr) => ({
                ...curr,
                meta: {
                    loading: false,
                    status: FormStatus.error,
                    message: error.message || "Gagal memproses ticket."
                }
            }));
            return false;
        }
    }

    return {
        state,
        data,
        editingTicket,
        isLoading,
        status,
        message,
        startCreate,
        startEdit,
        submitForm
    };
}

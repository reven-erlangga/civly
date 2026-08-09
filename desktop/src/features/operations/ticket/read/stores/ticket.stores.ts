import { derived, get, writable } from "svelte/store";
import { fetchTickets, fetchTicketDetail } from "../../shared/services/ticket-repository.service";
import type { Ticket, TicketState } from "../../shared/types/ticket.type";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { FormStatus } from "@shared/type/response.type";
import { colors } from "$lib/guidelines";

const initialState: TicketState = {
    view: "list",
    selectedTicket: null,
    searchQuery: "",
    selectedStatus: "All",
    selectedPriority: "All",
    showModal: false,
    showDetailModal: false,
    data: [],
    meta: {
        loading: false,
        message: "",
        status: FormStatus.idle
    }
};

export function createTicketStore() {
    const state = writable<TicketState>({ ...initialState });

    const view = derived(state, ($state) => $state.view);
    const tickets = derived(state, ($state) => $state.data || []);
    const selectedTicket = derived(state, ($state) => $state.selectedTicket);
    const searchQuery = derived(state, ($state) => $state.searchQuery);
    const selectedStatus = derived(state, ($state) => $state.selectedStatus);
    const selectedPriority = derived(state, ($state) => $state.selectedPriority);
    const showModal = derived(state, ($state) => $state.showModal);
    const showDetailModal = derived(state, ($state) => $state.showDetailModal);
    
    const isLoading = derived(state, ($state) => $state.meta.loading);
    const status = derived(state, ($state) => $state.meta.status);
    const message = derived(state, ($state) => $state.meta.message);

    const filteredTickets = derived(
        [tickets, searchQuery, selectedStatus, selectedPriority],
        ([$tickets, $searchQuery, $selectedStatus, $selectedPriority]) => {
            return $tickets.filter((ticket) => {
                const matchesSearch =
                    ticket.title.toLowerCase().includes($searchQuery.toLowerCase()) ||
                    (ticket.description && ticket.description.toLowerCase().includes($searchQuery.toLowerCase())) ||
                    ticket.id.toLowerCase().includes($searchQuery.toLowerCase());

                const matchesStatus = $selectedStatus === "All" || ticket.status === $selectedStatus;
                const matchesPriority = $selectedPriority === "All" || ticket.priority === $selectedPriority;

                return matchesSearch && matchesStatus && matchesPriority;
            });
        }
    );

    function setView(viewVal: "list" | "detail") {
        state.update((current) => ({ ...current, view: viewVal }));
    }

    function setSearchQuery(query: string) {
        state.update((current) => ({ ...current, searchQuery: query }));
    }

    function setSelectedStatus(statusVal: string) {
        state.update((current) => ({ ...current, selectedStatus: statusVal }));
    }

    // Load tickets function
    async function loadTickets() {
        state.update((current) => ({
            ...current,
            meta: {
                ...current.meta,
                loading: true,
                status: FormStatus.loading
            }
        }));
        try {
            const serverUrl = resolveServerUrl();
            const currentStatus = get(selectedStatus);
            const currentPriority = get(selectedPriority);
            const resData = await fetchTickets(serverUrl, currentStatus, currentPriority);
            state.update((current) => ({
                ...current,
                data: resData,
                meta: {
                    loading: false,
                    status: FormStatus.success,
                    message: ""
                }
            }));
        } catch (error: any) {
            state.update((current) => ({
                ...current,
                meta: {
                    loading: false,
                    status: FormStatus.error,
                    message: error.message || "Gagal memuat ticket."
                }
            }));
        }
    }

    function setSelectedPriority(priorityVal: string) {
        state.update((current) => ({ ...current, selectedPriority: priorityVal }));
        loadTickets();
    }

    function openModal(ticket?: Ticket) {
        state.update((current) => ({
            ...current,
            showModal: true
        }));
    }

    function closeModal() {
        state.update((current) => ({
            ...current,
            showModal: false
        }));
    }

    function openCreate() {
        openModal();
    }

    function openEdit(ticket: Ticket) {
        openModal(ticket);
    }

    function closeDetailModal() {
        state.update((current) => ({
            ...current,
            showDetailModal: false
        }));
    }

    async function openDetail(id: string) {
        state.update((current) => ({
            ...current,
            showDetailModal: true,
            selectedTicket: null,
            meta: {
                loading: true,
                status: FormStatus.loading,
                message: ""
            }
        }));
        try {
            const serverUrl = resolveServerUrl();
            const detail = await fetchTicketDetail(serverUrl, id);
            state.update((current) => ({
                ...current,
                selectedTicket: detail,
                meta: {
                    loading: false,
                    status: FormStatus.success,
                    message: ""
                }
            }));
        } catch (error: any) {
            state.update((current) => ({
                ...current,
                meta: {
                    loading: false,
                    status: FormStatus.error,
                    message: error.message || "Gagal memuat detail ticket."
                }
            }));
        }
    }

    function goBack() {
        state.update((current) => ({
            ...current,
            view: "list",
            selectedTicket: null
        }));
        loadTickets();
    }

    function addTicket(ticket: Ticket) {
        state.update((current) => ({
            ...current,
            data: [ticket, ...(current.data || [])]
        }));
    }

    function updateTicket(ticket: Ticket) {
        state.update((current) => ({
            ...current,
            data: (current.data || []).map((t) => t.id === ticket.id ? ticket : t)
        }));
    }

    function reset() {
        state.set({ ...initialState });
    }

    function clear() {
        state.update((current) => ({
            ...current,
            data: [],
            selectedTicket: null,
            meta: {
                loading: false,
                status: FormStatus.idle,
                message: ""
            }
        }));
    }

    return {
        state,
        view,
        tickets,
        selectedTicket,
        isLoading,
        status,
        message,
        searchQuery,
        selectedStatus,
        selectedPriority,
        showModal,
        showDetailModal,
        filteredTickets,
        setView,
        setSearchQuery,
        setSelectedStatus,
        setSelectedPriority,
        openCreate,
        openEdit,
        openModal,
        closeModal,
        closeDetailModal,
        openDetail,
        goBack,
        loadTickets,
        addTicket,
        updateTicket,
        reset,
        clear
    };
}


export function getPriorityColor(priority: string) {
    if (priority === "High") return colors.danger;
    if (priority === "Medium") return colors.warning;
    return colors.success;
}

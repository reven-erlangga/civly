import { writable, derived } from "svelte/store";
import type { ChatMessage, ChatState } from "../types/assistant.type";

const initialState: ChatState = {
    messages: [],
    isLoading: false,
    error: null,
    selectedModel: null,
};

function createChatStore() {
    const { subscribe, set, update } = writable<ChatState>(initialState);

    return {
        subscribe,
        set,
        update,
        addMessage(message: ChatMessage) {
            update((state) => ({
                ...state,
                messages: [...state.messages, message],
            }));
        },
        setLoading(loading: boolean) {
            update((state) => ({ ...state, isLoading: loading }));
        },
        setError(error: string | null) {
            update((state) => ({ ...state, error }));
        },
        setModel(model: string) {
            update((state) => ({ ...state, selectedModel: model }));
        },
        reset() {
            set(initialState);
        },
    };
}

export const chatStore = createChatStore();

export const chatMessages = derived(chatStore, ($store) => $store.messages);
export const chatLoading = derived(chatStore, ($store) => $store.isLoading);

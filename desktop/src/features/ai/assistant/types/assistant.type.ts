export interface ChatMessage {
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    timestamp?: string;
    model?: string;
}

export interface AIModel {
    id: string;
    name: string;
    provider: string;
}

export interface ChatState {
    messages: ChatMessage[];
    isLoading: boolean;
    error: string | null;
    selectedModel: string | null;
}

export interface ChatMutationData {
    chat: {
        response: string;
        model: string;
    };
}

export interface ChatMutationVariables {
    message: string;
    model?: string;
}

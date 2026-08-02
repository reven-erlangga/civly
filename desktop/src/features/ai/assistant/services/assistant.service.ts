import type { ChatMessage } from "../types/assistant.type";
import { formatGraphqlUrl } from "@shared/utils/sync/format.util";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { CHAT_MUTATION, GET_CHAT_HISTORY_QUERY } from "../graphql/chat.graphql";

export async function sendChatMessage(
    serverUrl: string,
    message: string,
    model?: string,
): Promise<{ response: string; model: string }> {
    if (!serverUrl) throw new Error("URL Server wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    const { data } = await client.mutate({
        mutation: CHAT_MUTATION,
        variables: { message, model },
    });
    return data.chat;
}

export async function fetchChatHistory(serverUrl: string): Promise<ChatMessage[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    const { data } = await client.query({
        query: GET_CHAT_HISTORY_QUERY,
        fetchPolicy: "cache-first",
    });
    return data.chatHistory ?? [];
}

export function normalizeError(err: unknown): string {
    if (err instanceof Error) return err.message;
    return "Terjadi kesalahan yang tidak diketahui.";
}

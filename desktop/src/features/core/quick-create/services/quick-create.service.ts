import { formatGraphqlUrl } from "@shared/utils/sync/format.util";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { QUICK_CREATE_TICKET_MUTATION } from "../graphql/quick-create.graphql";

export async function quickCreateTicket(serverUrl: string, title: string, priority?: string) {
    if (!serverUrl) throw new Error("URL Server wajib diisi.");
    const endpoint = formatGraphqlUrl(serverUrl);
    const client = getApolloClient(endpoint);
    const { data } = await client.mutate({
        mutation: QUICK_CREATE_TICKET_MUTATION,
        variables: { title, priority },
    });
    return data.createTicket;
}

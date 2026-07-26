import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client/core";

const apolloClients = new Map<string, ApolloClient>();

export function getGraphqlEndpointCandidates(serverUrl: string): string[] {
    const url = new URL(serverUrl);
    const rawUrl = url.toString();
    const normalizedPath = url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "");
    const fallbackUrl = new URL(rawUrl);

    fallbackUrl.pathname = normalizedPath.endsWith("/graphql") ? normalizedPath : `${normalizedPath}/graphql`;

    return Array.from(new Set([rawUrl, fallbackUrl.toString()]));
}

export function getApolloClient(graphqlUrl: string, headers?: Record<string, string>): ApolloClient {
    const existingClient = apolloClients.get(graphqlUrl);

    if (existingClient) {
        return existingClient;
    }

    const client = new ApolloClient({
        link: new HttpLink({
            uri: graphqlUrl,
            headers: headers || {}
        }),
        cache: new InMemoryCache({
            typePolicies: {
                Query: {
                    fields: {
                        banners: {
                            keyArgs: ["isActive"],
                            merge: false
                        }
                    }
                },
                Banner: {
                    keyFields: ["id"]
                }
            }
        }),
        defaultOptions: {
            watchQuery: {
                fetchPolicy: "cache-and-network",
                nextFetchPolicy: "cache-first",
                returnPartialData: true
            },
            query: {
                fetchPolicy: "cache-first"
            }
        } as any
    });

    apolloClients.set(graphqlUrl, client);

    return client;
}

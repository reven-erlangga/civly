import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from "@apollo/client/core";
import {
    persistApolloCache,
    restoreApolloCache,
} from "./apollo-cache-persist.util";

type ClientEntry = {
    client: ApolloClient;
    cache: InMemoryCache;
    url: string;
    setHeaders: (headers: Record<string, string>) => void;
};

const apolloClients = new Map<string, ClientEntry>();

let persistListenersBound = false;

function bindPersistListeners(): void {
    if (persistListenersBound || typeof window === "undefined") return;
    persistListenersBound = true;

    const persistAll = () => {
        apolloClients.forEach((entry) => {
            persistApolloCache(entry.cache, entry.url);
        });
    };

    window.addEventListener("beforeunload", persistAll);
    window.addEventListener("pagehide", persistAll);
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") persistAll();
    });
}

export function getApolloClient(graphqlUrl: string, headers?: Record<string, string>): ApolloClient {
    let entry = apolloClients.get(graphqlUrl);

    if (!entry) {
        // Headers are resolved per request so a refreshed token or device
        // fingerprint is never frozen into a cached client.
        let currentHeaders: Record<string, string> = headers ?? {};

        const headerLink = new ApolloLink((operation, forward) => {
            const context = operation.getContext();
            let apiKey: string | null = null;
            try {
                apiKey = typeof localStorage !== "undefined" ? localStorage.getItem("pref_backend_api_key") : null;
            } catch { /* abaikan */ }
            operation.setContext({
                headers: {
                    ...currentHeaders,
                    ...(apiKey ? { "X-API-Key": apiKey } : {}),
                    ...(context.headers ?? {}),
                },
            });
            return forward(operation);
        });

        const cache = new InMemoryCache({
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
        });
        restoreApolloCache(cache, graphqlUrl);

        const client = new ApolloClient({
            link: headerLink.concat(new HttpLink({ uri: graphqlUrl })),
            cache,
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

        entry = {
            client,
            cache,
            url: graphqlUrl,
            setHeaders: (next) => {
                currentHeaders = next;
            },
        };
        apolloClients.set(graphqlUrl, entry);
        bindPersistListeners();
    }

    if (headers) entry.setHeaders(headers);

    return entry.client;
}

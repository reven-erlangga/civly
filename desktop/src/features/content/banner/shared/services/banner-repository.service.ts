import type { FetchPolicy } from "@apollo/client/core";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders } from "@shared/utils/sync.util";

// Banner is read-only on the client side (no offline-write mutations needed)
import {
    GET_ACTIVE_BANNERS_GRAPHQL,
    GET_BANNER_BY_ID_GRAPHQL,
    BANNERS_STREAM_SUBSCRIPTION_GRAPHQL
} from "../../read/graphql/get-active-banners.graphql";
import type {
    Banner,
    GetBannersQueryData,
    GetBannersQueryVariables,
    GetBannerByIdQueryData,
    GetBannerByIdQueryVariables,
    BannersStreamSubscriptionData,
    BannersStreamSubscriptionVariables
} from "../types/banner.type";

export function isWithinSchedule(banner: Banner, nowMs: number): boolean {
    const startMs = banner.startAt ? Date.parse(banner.startAt) : null;
    const endMs = banner.endAt ? Date.parse(banner.endAt) : null;

    if (Number.isNaN(startMs)) return false;
    if (Number.isNaN(endMs)) return false;

    const afterStart = startMs === null || startMs <= nowMs;
    const beforeEnd = endMs === null || endMs >= nowMs;

    return afterStart && beforeEnd;
}

export function sortBanners(a: Banner, b: Banner): number {
    const aStart = a.startAt ? Date.parse(a.startAt) : Number.POSITIVE_INFINITY;
    const bStart = b.startAt ? Date.parse(b.startAt) : Number.POSITIVE_INFINITY;

    if (aStart !== bStart) {
        return aStart - bStart;
    }

    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
}

export function mapActiveBanners(records: Banner[] | null | undefined): Banner[] {
    const nowMs = Date.now();

    return (records ?? [])
        .filter((banner) => banner.isActive && isWithinSchedule(banner, nowMs))
        .sort(sortBanners);
}

export async function fetchActiveBanners(
    serverUrl: string,
    fetchPolicy: FetchPolicy = "cache-first"
): Promise<Banner[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<GetBannersQueryData, GetBannersQueryVariables>({
            query: GET_ACTIVE_BANNERS_GRAPHQL,
            variables: { isActive: true },
            fetchPolicy,
            context: { headers }
        });

        return mapActiveBanners(result.data?.banners);
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function fetchBannerById(
    serverUrl: string,
    id: string
): Promise<Banner | null> {
    if (!serverUrl || !id) return null;
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<GetBannerByIdQueryData, GetBannerByIdQueryVariables>({
            query: GET_BANNER_BY_ID_GRAPHQL,
            variables: { id },
            context: { headers }
        });

        return result.data?.banner ?? null;
    } catch (error) {
        console.warn(`Failed to fetch banner ${id}:`, error);
        return null;
    }
}

export function subscribeBannersStream(
    serverUrl: string,
    onNext: (banner: Banner) => void,
    onError?: (error: any) => void
) {
    if (!serverUrl) return () => {};
    const endpoint = formatGraphqlUrl(serverUrl);
    let subscription: { unsubscribe: () => void } | null = null;
    let cancelled = false;

    // Set up the stream asynchronously (device headers + Apollo), but return the
    // unsubscribe function synchronously so callers can cancel immediately.
    getDeviceHeaders().then(async (headers) => {
        if (cancelled) return;
        const client = getApolloClient(endpoint, headers);
        const observable = client.subscribe<BannersStreamSubscriptionData, BannersStreamSubscriptionVariables>({
            query: BANNERS_STREAM_SUBSCRIPTION_GRAPHQL,
            variables: { isActive: true },
            context: { headers }
        });

        subscription = observable.subscribe({
            next(result) {
                if (result.data?.bannersStream) {
                    onNext(result.data.bannersStream);
                }
            },
            error(err) {
                if (onError) onError(err);
            }
        });
    });

    return () => {
        cancelled = true;
        subscription?.unsubscribe();
    };
}

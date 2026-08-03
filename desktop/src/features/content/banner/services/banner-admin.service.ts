import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders } from "@shared/utils/sync.util";
import {
    LIST_BANNERS_QUERY,
    CREATE_BANNER_MUTATION,
    UPDATE_BANNER_MUTATION,
    DELETE_BANNER_MUTATION,
    TOGGLE_BANNER_ACTIVE_MUTATION,
} from "../graphql/banner-admin.graphql";
import type {
    Banner,
    CreateBannerInput,
    UpdateBannerInput,
} from "../types/banner.type";

function normalizeError(error: unknown, endpoint: string): Error {
    if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (
            msg.includes("failed to fetch") ||
            msg.includes("networkerror") ||
            msg.includes("network error") ||
            msg.includes("load error")
        ) {
            return new Error(
                `Tidak dapat terhubung ke server (${endpoint}). Pastikan server backend sudah berjalan.`,
            );
        }
        return error;
    }
    return new Error(String(error));
}

type ListBannersData = { banners: Banner[] };
type SingleBannerData = { createBanner?: Banner; updateBanner?: Banner; toggleBannerActive?: Banner };

export async function fetchAllBanners(serverUrl: string): Promise<Banner[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<ListBannersData>({
            query: LIST_BANNERS_QUERY,
            fetchPolicy: "network-only",
            context: { headers },
        });
        return result.data?.banners ?? [];
    } catch (error) {
        throw normalizeError(error, endpoint);
    }
}

export async function createBanner(
    serverUrl: string,
    input: CreateBannerInput,
): Promise<Banner> {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<SingleBannerData>({
            mutation: CREATE_BANNER_MUTATION,
            variables: { input },
            context: { headers },
        });
        if (!result.data?.createBanner) {
            throw new Error("Gagal membuat banner.");
        }
        return result.data.createBanner;
    } catch (error) {
        throw normalizeError(error, endpoint);
    }
}

export async function updateBanner(
    serverUrl: string,
    id: string,
    input: UpdateBannerInput,
): Promise<Banner> {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<SingleBannerData>({
            mutation: UPDATE_BANNER_MUTATION,
            variables: { id, input },
            context: { headers },
        });
        if (!result.data?.updateBanner) {
            throw new Error("Gagal memperbarui banner.");
        }
        return result.data.updateBanner;
    } catch (error) {
        throw normalizeError(error, endpoint);
    }
}

export async function deleteBanner(
    serverUrl: string,
    id: string,
): Promise<boolean> {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<{ deleteBanner: boolean }>({
            mutation: DELETE_BANNER_MUTATION,
            variables: { id },
            context: { headers },
        });
        return result.data?.deleteBanner ?? false;
    } catch (error) {
        throw normalizeError(error, endpoint);
    }
}

export async function toggleBannerActive(
    serverUrl: string,
    id: string,
    isActive: boolean,
): Promise<Banner> {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.mutate<SingleBannerData>({
            mutation: TOGGLE_BANNER_ACTIVE_MUTATION,
            variables: { id, isActive },
            context: { headers },
        });
        if (!result.data?.toggleBannerActive) {
            throw new Error("Gagal mengubah status banner.");
        }
        return result.data.toggleBannerActive;
    } catch (error) {
        throw normalizeError(error, endpoint);
    }
}

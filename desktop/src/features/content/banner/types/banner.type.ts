export type Banner = {
    id: string;
    title: string;
    content: string;
    isActive: boolean;
    startAt: string | null;
    endAt: string | null;
    createdAt: string;
    meta?: Record<string, unknown> | null;
};

export type CreateBannerInput = {
    title: string;
    content: string;
    isActive?: boolean;
    meta?: Record<string, unknown> | null;
    startAt?: string | null;
    endAt?: string | null;
};

export type UpdateBannerInput = {
    title?: string;
    content?: string;
    isActive?: boolean;
    meta?: Record<string, unknown> | null;
    startAt?: string | null;
    endAt?: string | null;
};

export type BannerFormState = {
    id?: string;
    title: string;
    content: string;
    isActive: boolean;
    meta: string;
    startAt: string;
    endAt: string;
    status?: string;
    message?: string;
    errors?: Record<string, string>;
};

export type GetBannersQueryData = {
    banners: Banner[];
};

export type GetBannersQueryVariables = {
    isActive: boolean;
};

export type GetBannerByIdQueryData = {
    banner: Banner | null;
};

export type GetBannerByIdQueryVariables = {
    id: string;
};

export type BannersStreamSubscriptionData = {
    bannersStream: Banner;
};

export type BannersStreamSubscriptionVariables = {
    isActive?: boolean;
};


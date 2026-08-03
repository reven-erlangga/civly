export type Banner = {
    id: string;
    title: string;
    content: string;
    isActive: boolean;
    startAt: string | null;
    endAt: string | null;
    createdAt: string;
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


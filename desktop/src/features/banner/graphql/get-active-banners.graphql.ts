import { gql } from "@apollo/client/core";

export const GET_ACTIVE_BANNERS_GRAPHQL = gql`
    query GetActiveBanners($isActive: Boolean!) {
        banners(isActive: $isActive) {
            id
            title
            content
            isActive
            startAt
            endAt
            createdAt
        }
    }
`;

export const GET_BANNER_BY_ID_GRAPHQL = gql`
    query GetBannerById($id: ID!) {
        banner(id: $id) {
            id
            title
            content
            isActive
            startAt
            endAt
            createdAt
        }
    }
`;

export const BANNERS_STREAM_SUBSCRIPTION_GRAPHQL = gql`
    subscription BannersStream($isActive: Boolean) {
        bannersStream(isActive: $isActive) {
            id
            title
            content
            isActive
            startAt
            endAt
            createdAt
        }
    }
`;


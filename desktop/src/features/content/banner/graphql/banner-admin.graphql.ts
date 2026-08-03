import { gql } from "@apollo/client/core";

export const LIST_BANNERS_QUERY = gql`
    query ListBanners {
        banners {
            id
            title
            content
            isActive
            startAt
            endAt
            createdAt
            meta
        }
    }
`;

export const CREATE_BANNER_MUTATION = gql`
    mutation CreateBanner($input: CreateBannerInput!) {
        createBanner(input: $input) {
            id
            title
            content
            isActive
            startAt
            endAt
            createdAt
            meta
        }
    }
`;

export const UPDATE_BANNER_MUTATION = gql`
    mutation UpdateBanner($id: ID!, $input: UpdateBannerInput!) {
        updateBanner(id: $id, input: $input) {
            id
            title
            content
            isActive
            startAt
            endAt
            createdAt
            meta
        }
    }
`;

export const DELETE_BANNER_MUTATION = gql`
    mutation DeleteBanner($id: ID!) {
        deleteBanner(id: $id)
    }
`;

export const TOGGLE_BANNER_ACTIVE_MUTATION = gql`
    mutation ToggleBannerActive($id: ID!, $isActive: Boolean!) {
        toggleBannerActive(id: $id, isActive: $isActive) {
            id
            title
            content
            isActive
            startAt
            endAt
            createdAt
            meta
        }
    }
`;

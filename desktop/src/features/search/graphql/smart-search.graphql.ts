import { gql } from "@apollo/client/core";

export const SMART_SEARCH_QUERY = gql`
    query SmartSearch($input: SmartSearchInput!) {
        smartSearch(input: $input) {
            id
            title
            subtitle
            category
            icon
            path
        }
    }
`;

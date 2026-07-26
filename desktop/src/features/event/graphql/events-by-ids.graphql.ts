import { gql } from "@apollo/client/core";

export const EVENTS_BY_IDS_QUERY = gql`
    query EventsByIds($ids: [UUID!]!) {
        eventsByIds(ids: $ids) {
            id
            title
            description
            eventDate
            createdAt
        }
    }
`;

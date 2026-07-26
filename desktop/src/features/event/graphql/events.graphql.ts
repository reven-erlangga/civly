import { gql } from "@apollo/client/core";

export const EVENTS_QUERY = gql`
    query Events($month: Int, $year: Int) {
        events(month: $month, year: $year) {
            id
            title
            description
            eventDate
            createdAt
        }
    }
`;

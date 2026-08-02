import { gql } from "@apollo/client/core";

export const LIST_STICKY_NOTES_QUERY = gql`
    query ListStickyNotes($limit: Int) {
        listStickyNotes(limit: $limit) {
            id
            pcFingerprint
            title
            content
            color
            createdAt
            updatedAt
        }
    }
`;

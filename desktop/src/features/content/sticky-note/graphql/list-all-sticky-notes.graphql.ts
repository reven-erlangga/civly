import { gql } from "@apollo/client/core";

export const LIST_ALL_STICKY_NOTES_QUERY = gql`
    query ListAllStickyNotes {
        listAllStickyNotes {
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

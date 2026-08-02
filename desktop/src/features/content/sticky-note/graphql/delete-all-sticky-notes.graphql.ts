import { gql } from "@apollo/client/core";

export const DELETE_ALL_STICKY_NOTES_MUTATION = gql`
    mutation DeleteAllStickyNotes {
        deleteAllStickyNotes
    }
`;

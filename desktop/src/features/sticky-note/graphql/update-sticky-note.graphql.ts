import { gql } from "@apollo/client/core";

export const UPDATE_STICKY_NOTE_MUTATION = gql`
    mutation UpdateStickyNote($input: UpdateStickyNoteInput!) {
        updateStickyNote(input: $input) {
            id
            title
            content
            color
            updatedAt
        }
    }
`;

import { gql } from "@apollo/client/core";

export const CREATE_STICKY_NOTE_MUTATION = gql`
    mutation CreateStickyNote($input: CreateStickyNoteInput!) {
        createStickyNote(input: $input) {
            id
            pcFingerprint
            title
            content
            color
            createdAt
        }
    }
`;

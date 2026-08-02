import { gql } from "@apollo/client/core";

export const DELETE_STICKY_NOTE_MUTATION = gql`
    mutation DeleteStickyNote($id: UUID!) {
        deleteStickyNote(id: $id)
    }
`;

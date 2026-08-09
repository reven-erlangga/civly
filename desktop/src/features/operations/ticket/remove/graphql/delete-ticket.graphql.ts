import { gql } from "@apollo/client/core";

export const DELETE_TICKET_MUTATION = gql`
    mutation RemoveTicket($id: UUID!) {
        deleteTicket(id: $id)
    }
`;

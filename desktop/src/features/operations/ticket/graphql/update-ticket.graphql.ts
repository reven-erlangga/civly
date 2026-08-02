import { gql } from "@apollo/client/core";

export const UPDATE_TICKET_MUTATION = gql`
    mutation ResolveTicket($id: UUID!, $input: UpdateTicketInput!) {
        updateTicket(id: $id, ticketData: $input) {
            id
            title
            status
            priority
        }
    }
`;

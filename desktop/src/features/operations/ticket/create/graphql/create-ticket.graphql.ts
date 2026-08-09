import { gql } from "@apollo/client/core";

export const CREATE_TICKET_MUTATION = gql`
    mutation OpenTicket($input: CreateTicketInput!) {
        createTicket(ticketData: $input) {
            id
            title
            status
            priority
            attachmentAssetIds
            createdBy
        }
    }
`;

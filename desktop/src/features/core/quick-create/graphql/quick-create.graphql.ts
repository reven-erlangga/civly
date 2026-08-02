import { gql } from "@apollo/client/core";

export const QUICK_CREATE_TICKET_MUTATION = gql`
  mutation QuickCreateTicket($title: String!, $priority: String) {
    createTicket(input: { title: $title, priority: $priority }) {
      id
      title
      status
    }
  }
`;

import { gql } from "@apollo/client/core";

export const DELETE_EVENT_MUTATION = gql`
  mutation DeleteEvent($id: UUID!) {
    deleteEvent(id: $id)
  }
`;

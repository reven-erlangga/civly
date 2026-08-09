import { gql } from "@apollo/client/core";

export const UPDATE_EVENT_MUTATION = gql`
  mutation UpdateEvent($id: UUID!, $input: UpdateEventInput!) {
    updateEvent(id: $id, input: $input) {
      id
      title
      description
      eventDate
      projectId
      createdAt
    }
  }
`;

import { gql } from "@apollo/client/core";

export const CREATE_EVENT_MUTATION = gql`
  mutation CreateEvent($input: CreateEventInput!) {
    createEvent(input: $input) {
      id
      title
      description
      eventDate
      projectId
      createdAt
    }
  }
`;

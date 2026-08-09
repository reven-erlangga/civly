import { gql } from "@apollo/client/core";

export const UPDATE_PROCUREMENT_MUTATION = gql`
  mutation UpdateProcurement($id: UUID!, $input: UpdateProcurementInput!) {
    updateProcurement(id: $id, input: $input) {
      id
      code
      name
      description
      budget
      deadline
      startDate
      status
      priority
      category
      currency
      location
      progress
      officerId
      officer {
        id
        name
        title
        email {
          id
          censored
          type
        }
        phone {
          id
          censored
          type
        }
      }
      clientId
      client {
        id
        name
      }
      notes
      updatedAt
    }
  }
`;

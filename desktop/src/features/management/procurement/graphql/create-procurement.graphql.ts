import { gql } from "@apollo/client/core";

export const CREATE_PROCUREMENT_MUTATION = gql`
  mutation CreateProcurement($input: CreateProcurementInput!) {
    createProcurement(input: $input) {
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
      createdAt
      updatedAt
    }
  }
`;

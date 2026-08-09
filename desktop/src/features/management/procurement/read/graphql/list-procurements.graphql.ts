import { gql } from "@apollo/client/core";

export const LIST_PROCUREMENTS_QUERY = gql`
  query Procurements {
    procurements {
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

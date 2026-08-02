import { gql } from "@apollo/client/core";

export const GET_PROCUREMENT_QUERY = gql`
  query ProcurementDetail($id: UUID!) {
    procurementDetail(id: $id) {
      id
      code
      name
      description
      budget
      deadline
      status
      priority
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

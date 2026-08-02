import { gql } from "@apollo/client/core";

export const DELETE_BACKUP_MUTATION = gql`
  mutation DeleteBackup($id: ID!) {
    deleteBackup(id: $id)
  }
`;

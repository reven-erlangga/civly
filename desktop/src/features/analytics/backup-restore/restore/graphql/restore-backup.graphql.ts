import { gql } from "@apollo/client/core";

export const RESTORE_BACKUP_MUTATION = gql`
  mutation RestoreBackup($id: UUID!) {
    restoreBackup(id: $id)
  }
`;

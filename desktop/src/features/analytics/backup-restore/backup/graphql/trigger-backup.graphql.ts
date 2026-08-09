import { gql } from "@apollo/client/core";

export const TRIGGER_BACKUP_MUTATION = gql`
  mutation TriggerBackup {
    triggerBackup {
      id
      filename
      filePath
      fileSize
      status
      meta
      remoteUrl
      createdAt
      restoredAt
    }
  }
`;

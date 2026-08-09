import { gql } from "@apollo/client/core";

export const LIST_BACKUPS_QUERY = gql`
  query Backups {
    backups {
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

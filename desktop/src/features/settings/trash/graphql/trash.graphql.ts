import { gql } from "@apollo/client/core";

export const LIST_TRASH_QUERY = gql`
  query ListTrash {
    trashItems {
      id
      type
      name
      deletedAt
      originalId
    }
  }
`;

export const RESTORE_FROM_TRASH_MUTATION = gql`
  mutation RestoreFromTrash($id: UUID!) {
    restoreFromTrash(id: $id) {
      id
      type
      name
    }
  }
`;

export const PERMANENTLY_DELETE_MUTATION = gql`
  mutation PermanentlyDelete($id: UUID!) {
    permanentlyDelete(id: $id)
  }
`;

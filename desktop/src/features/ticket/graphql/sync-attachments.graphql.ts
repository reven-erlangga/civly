import { gql } from "@apollo/client/core";

export const SYNC_ATTACHMENTS_MUTATION = gql`
    mutation SyncAttachments($ticketId: UUID!, $assetIds: [UUID!]!) {
        syncTicketAttachments(ticketId: $ticketId, assetIds: $assetIds) {
            id
            title
            attachmentAssetIds
            attachments {
                id
                name
                filePath
                fileSize
                mimeType
            }
        }
    }
`;

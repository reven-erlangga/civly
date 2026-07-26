import { gql } from "@apollo/client/core";

export const VIEW_TICKET_QUERY = gql`
    query ViewTicket($id: UUID!) {
        ticket(id: $id) {
            id
            title
            description
            status
            priority
            attachmentAssetIds
            attachments {
                id
                name
                filePath
                fileSize
                mimeType
            }
            createdBy
            createdAt
            updatedAt
        }
    }
`;

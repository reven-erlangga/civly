import { gql } from "@apollo/client/core";

export const LIST_TICKETS_QUERY = gql`
    query SearchTickets($status: String, $priority: String) {
        listTickets(page: 1, limit: 10, sort: "-created_at", filterStatus: $status, filterPriority: $priority) {
            page
            limit
            total
            totalPages
            data {
                id
                title
                status
                priority
                attachmentAssetIds
                attachments {
                    id
                    name
                    filePath
                    mimeType
                }
            }
        }
    }
`;

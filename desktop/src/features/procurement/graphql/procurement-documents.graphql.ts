import { gql } from "@apollo/client/core";

export const PROCUREMENT_DOCUMENTS_QUERY = gql`
    query ProcurementDocuments($procurementId: UUID!) {
        procurementDocuments(procurementId: $procurementId) {
            id
            procurementId
            identity
            url
            documentName
            fileSize
            mimeType
            createdAt
        }
    }
`;

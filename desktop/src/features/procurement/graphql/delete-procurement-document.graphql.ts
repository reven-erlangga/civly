import { gql } from "@apollo/client/core";

export const DELETE_PROCUREMENT_DOCUMENT_MUTATION = gql`
    mutation DeleteProcurementDocument($id: UUID!) {
        deleteProcurementDocument(id: $id)
    }
`;

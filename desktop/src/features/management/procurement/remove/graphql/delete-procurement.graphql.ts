import { gql } from "@apollo/client/core";

export const DELETE_PROCUREMENT_MUTATION = gql`
    mutation DeleteProcurement($id: UUID!) {
        deleteProcurement(id: $id) {
            id
        }
    }
`;

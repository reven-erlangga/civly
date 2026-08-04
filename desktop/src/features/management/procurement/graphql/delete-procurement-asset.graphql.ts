import { gql } from "@apollo/client/core";

export const DELETE_PROCUREMENT_ASSET_MUTATION = gql`
    mutation DeleteProcurementAsset($id: UUID!) {
        deleteProcurementAsset(id: $id)
    }
`;

import { gql } from "@apollo/client/core";

export const UPDATE_PROCUREMENT_ASSET_MUTATION = gql`
    mutation UpdateProcurementAsset($id: UUID!, $input: UpdateProcurementAssetInput!) {
        updateProcurementAsset(id: $id, input: $input) {
            id
            procurementId
            assetName
            specification
            quantity
            unit
            createdAt
            updatedAt
        }
    }
`;

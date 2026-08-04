import { gql } from "@apollo/client/core";

export const ADD_PROCUREMENT_ASSET_MUTATION = gql`
    mutation AddProcurementAsset($procurementId: UUID!, $input: CreateProcurementAssetInput!) {
        addProcurementAsset(procurementId: $procurementId, input: $input) {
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

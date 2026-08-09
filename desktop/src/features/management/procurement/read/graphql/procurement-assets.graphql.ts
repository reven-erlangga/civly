import { gql } from "@apollo/client/core";

export const PROCUREMENT_ASSETS_QUERY = gql`
    query ProcurementAssets($procurementId: UUID!) {
        procurementAssets(procurementId: $procurementId) {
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

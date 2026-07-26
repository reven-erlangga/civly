import { gql } from "@apollo/client/core";

export const PROCUREMENT_ACTIVITIES_QUERY = gql`
    query ProcurementActivities($procurementId: UUID!) {
        procurementActivities(procurementId: $procurementId) {
            id
            entityId
            entityType
            action
            description
            createdAt
        }
    }
`;

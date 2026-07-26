import { gql } from "@apollo/client/core";

export const PROCUREMENT_MILESTONES_QUERY = gql`
    query ProcurementMilestones($procurementId: UUID!) {
        procurementMilestones(procurementId: $procurementId) {
            id
            procurementId
            name
            description
            targetDate
            actualDate
            progress
            status
            createdAt
            updatedAt
        }
    }
`;

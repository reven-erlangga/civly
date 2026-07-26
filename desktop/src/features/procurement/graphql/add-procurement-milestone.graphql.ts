import { gql } from "@apollo/client/core";

export const ADD_PROCUREMENT_MILESTONE_MUTATION = gql`
    mutation AddProcurementMilestone($procurementId: UUID!, $input: CreateProcurementMilestoneInput!) {
        addProcurementMilestone(procurementId: $procurementId, input: $input) {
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

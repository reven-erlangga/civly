import { gql } from "@apollo/client/core";

export const UPDATE_PROCUREMENT_MILESTONE_MUTATION = gql`
    mutation UpdateProcurementMilestone($id: UUID!, $input: UpdateProcurementMilestoneInput!) {
        updateProcurementMilestone(id: $id, input: $input) {
            id
            procurementId
            name
            description
            targetDate
            actualDate
            progress
            status
            updatedAt
        }
    }
`;

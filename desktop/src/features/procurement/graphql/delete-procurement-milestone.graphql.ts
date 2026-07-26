import { gql } from "@apollo/client/core";

export const DELETE_PROCUREMENT_MILESTONE_MUTATION = gql`
    mutation DeleteProcurementMilestone($id: UUID!) {
        deleteProcurementMilestone(id: $id)
    }
`;

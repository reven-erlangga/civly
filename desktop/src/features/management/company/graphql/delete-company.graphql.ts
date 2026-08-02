import { gql } from "@apollo/client/core";

export const DELETE_COMPANY_MUTATION = gql`
    mutation RemoveCompany($id: UUID!) {
        deleteCompany(id: $id)
    }
`;

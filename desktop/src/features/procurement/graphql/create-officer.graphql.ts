import { gql } from "@apollo/client/core";

export const CREATE_OFFICER_MUTATION = gql`
    mutation CreateOfficer($input: CreateOfficerInput!) {
        createOfficer(input: $input) {
            id
            name
            title
            email {
                id
                censored
                type
            }
            phone {
                id
                censored
                type
            }
        }
    }
`;

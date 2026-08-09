import { gql } from "@apollo/client/core";

export const GET_COMPANY_QUERY = gql`
    query Company($id: UUID!) {
        company(id: $id) {
            id
            name
            code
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
            fax {
                id
                censored
                type
            }
            website
            fullAddress
            industry
            city
            province
            country
            postalCode
            legalEntity
            foundedYear
            employeesCount
            status
            description
            logo
            taxId
            createdAt
            updatedAt
        }
    }
`;

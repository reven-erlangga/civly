import { gql } from "@apollo/client/core";

export const UPDATE_COMPANY_MUTATION = gql`
    mutation EditCompany($id: UUID!, $data: UpdateCompanyInput!) {
        updateCompany(id: $id, companyData: $data) {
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

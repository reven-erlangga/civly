import { gql } from "@apollo/client/core";

export const TOKEN_LICENSE_MUTATION = gql`
    mutation TokenLicense($code: String!) {
        tokenLicense(code: $code) {
            status
            accessToken
            refreshToken
            expiresIn
            errorCode
        }
    }
`;

export const REFRESH_LICENSE_TOKEN_MUTATION = gql`
    mutation RefreshLicenseToken($refreshToken: String!) {
        refreshLicenseToken(refreshToken: $refreshToken) {
            status
            accessToken
            refreshToken
            expiresIn
            errorCode
        }
    }
`;

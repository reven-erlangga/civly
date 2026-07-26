import { gql } from "@apollo/client/core";

export const HEARTBEAT_LICENSE_MUTATION = gql`
    mutation HeartbeatLicense($code: String!) {
        heartbeatLicense(code: $code) {
            status
            errorCode
        }
    }
`;

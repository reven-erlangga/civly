export const VALIDATE_ACTIVATION_MUTATION = `
    mutation ValidateActivation($licenseKey: String!) {
        validateActivation(licenseKey: $licenseKey) {
            isValid
            message
            activatedAt
        }
    }
`;

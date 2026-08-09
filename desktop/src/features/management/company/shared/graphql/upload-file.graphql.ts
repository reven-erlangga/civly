import { gql } from "@apollo/client/core";

export const UPLOAD_FILE_MUTATION = gql`
    mutation UploadCompanyFile($input: UploadFileInput!) {
        uploadFile(input: $input) {
            id
            name
            filePath
            fileSize
            mimeType
            url
            createdAt
            updatedAt
        }
    }
`;

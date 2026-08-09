import { gql } from "@apollo/client/core";

export const LIST_PROJECTS_QUERY = gql`
    query Projects {
        projects {
            id
            code
            name
            description
            budget
            deadline
            status
            priority
            serviceProvider
            notes
            createdAt
            updatedAt
        }
    }
`;

export const GET_PROJECT_QUERY = gql`
    query Project($id: UUID!) {
        project(id: $id) {
            id
            code
            name
            description
            budget
            deadline
            status
            priority
            serviceProvider
            officerId
            clientId
            notes
            createdAt
            updatedAt
        }
    }
`;

export const CREATE_PROJECT_MUTATION = gql`
    mutation CreateProject($input: CreateProjectInput!) {
        createProject(input: $input) {
            id
            code
            name
            description
            budget
            deadline
            status
            priority
            serviceProvider
            notes
            createdAt
        }
    }
`;

export const UPDATE_PROJECT_MUTATION = gql`
    mutation UpdateProject($id: UUID!, $input: UpdateProjectInput!) {
        updateProject(id: $id, input: $input) {
            id
            code
            name
            description
            budget
            deadline
            status
            priority
            serviceProvider
            notes
            updatedAt
        }
    }
`;

export const DELETE_PROJECT_MUTATION = gql`
    mutation DeleteProject($id: UUID!) {
        deleteProject(id: $id)
    }
`;

export const PROJECT_DOCUMENTS_QUERY = gql`
    query ProjectDocuments($projectId: UUID!) {
        projectDocuments(projectId: $projectId) {
            id
            projectId
            identity
            url
            fileName
            fileSize
            mimeType
            isPinned
            shareToken
            createdAt
            updatedAt
        }
    }
`;

export const SHARED_PROJECT_DOCUMENT_QUERY = gql`
    query SharedProjectDocument($shareToken: String!) {
        sharedProjectDocument(shareToken: $shareToken) {
            id
            projectId
            url
            fileName
            fileSize
            mimeType
            createdAt
        }
    }
`;

export const ADD_PROJECT_DOCUMENT_MUTATION = gql`
    mutation AddProjectDocument($projectId: UUID!, $input: AddProjectDocumentInput!) {
        addProjectDocument(projectId: $projectId, input: $input) {
            id
            projectId
            identity
            url
            fileName
            fileSize
            mimeType
            isPinned
            createdAt
            updatedAt
        }
    }
`;

export const UPDATE_PROJECT_DOCUMENT_MUTATION = gql`
    mutation UpdateProjectDocument($id: UUID!, $input: UpdateProjectDocumentInput!) {
        updateProjectDocument(id: $id, input: $input) {
            id
            projectId
            url
            fileName
            fileSize
            mimeType
            isPinned
            updatedAt
        }
    }
`;

export const DELETE_PROJECT_DOCUMENT_MUTATION = gql`
    mutation DeleteProjectDocument($id: UUID!) {
        deleteProjectDocument(id: $id)
    }
`;

export const PIN_PROJECT_DOCUMENT_MUTATION = gql`
    mutation PinProjectDocument($id: UUID!) {
        pinProjectDocument(id: $id) {
            id
            isPinned
        }
    }
`;

export const UNPIN_PROJECT_DOCUMENT_MUTATION = gql`
    mutation UnpinProjectDocument($id: UUID!) {
        unpinProjectDocument(id: $id) {
            id
            isPinned
        }
    }
`;

export const SHARE_PROJECT_DOCUMENT_MUTATION = gql`
    mutation ShareProjectDocument($id: UUID!) {
        shareProjectDocument(id: $id) {
            shareToken
            shareUrl
        }
    }
`;

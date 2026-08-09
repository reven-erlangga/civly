import { gql } from "@apollo/client/core";

export const LIST_ACTIVITIES_QUERY = gql`
    query AllActivities($limit: Int, $offset: Int) {
        allActivities(limit: $limit, offset: $offset) {
            id
            entityId
            entityType
            action
            description
            procurementId
            createdAt
        }
    }
`;

export const ALL_ACTIVITIES_FILTERED_QUERY = gql`
    query AllActivitiesFiltered($filter: ActivityFilterInput!, $limit: Int, $offset: Int) {
        allActivitiesFiltered(filter: $filter, limit: $limit, offset: $offset) {
            id
            entityId
            entityType
            action
            description
            procurementId
            createdAt
        }
    }
`;

export const ACTIVITIES_BY_ENTITY_QUERY = gql`
    query ActivitiesByEntity($entityId: UUID!, $entityType: String!) {
        activities(entityId: $entityId, entityType: $entityType) {
            id
            entityId
            entityType
            action
            description
            procurementId
            createdAt
        }
    }
`;

export const ACTIVITIES_BY_PROCUREMENT_QUERY = gql`
    query ActivitiesByProcurement($procurementId: UUID!) {
        activitiesByProcurement(procurementId: $procurementId) {
            id
            entityId
            entityType
            action
            description
            procurementId
            createdAt
        }
    }
`;

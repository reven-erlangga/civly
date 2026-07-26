import type { DocumentNode } from "@apollo/client/core";

type EntityAction = `${string}:${string}`;
const mutationRegistry = new Map<EntityAction, DocumentNode>();

export function registerSyncMutation(entityType: string, action: string, mutation: DocumentNode) {
    mutationRegistry.set(`${entityType}:${action}` as EntityAction, mutation);
}

export function lookupSyncMutation(entityType: string, action: string): DocumentNode | null {
    return mutationRegistry.get(`${entityType}:${action}` as EntityAction) ?? null;
}

# Trash (Recycle Bin) — Internals

Supported entities are **soft-deleted** (a `deleted_at` timestamp is set) instead of being destroyed, then surfaced in the Trash screen where they can be **restored** or **deleted permanently**.

> Audience: developers. For end-user instructions see [Trash](/guide/features/trash).

## How it works

```mermaid
flowchart LR
    A[User deletes a record] --> B[Soft-delete set deleted_at]
    B --> C[Appears in Trash list]
    C --> D{Action}
    D -->|Restore| E[Clear deleted_at]
    D -->|Permanent delete| F[Hard delete row]
```

- **Delete** in the main feature performs a **soft delete**: the row is kept but flagged as deleted.
- The Trash screen lists all soft-deleted records.
- **Restore** clears the deleted flag so the record becomes active again.
- **Permanent delete** irreversibly removes the row.

## Module Structure

| File | Role | Description |
|------|------|-------------|
| `src/features/trash/types.rs` | Types | `TrashItem` (`id`, `type`, `originalId`, `name`, `deletedAt`) |
| `src/features/trash/service.rs` | Business Logic | Aggregates soft-deleted rows, parses the compound id, restore / hard delete |
| `src/features/trash/mod.rs` | GraphQL Resolvers | `trashItems`, `restoreFromTrash`, `permanentlyDelete` |
| `src/features/trash/tests.rs` | Tests | Per-entity restore and permanent-delete coverage |

## What's included in Trash

| Entity | Source | Restore | Permanent delete |
|--------|--------|---------|------------------|
| Procurement | `procurements` table | ✅ | ✅ |
| Banner | `banners` table | ✅ | ✅ |

> Only entities that support soft-deletion (`deleted_at`) appear in Trash. Other entity types are hard-deleted at the source and do not appear here.

Both sources are queried with `Column::DeletedAt.is_not_null()` and ordered by `deleted_at DESC`, so the most recently deleted item is first.

## Trash item identity

Each trash item uses a **compound id** in the form `<type>:<uuid>`:

```
procurement:6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a
banner:a1b2c3d4-0000-4000-8000-000000000000
```

This lets a single Trash screen manage multiple entity types without id collisions. The service splits on `:` — the prefix selects the SeaORM entity (`procurement` / `banner`), the remainder is parsed as the UUID primary key.

## User Flow

```mermaid
sequenceDiagram
    participant User
    participant UI as Trash Screen
    participant Backend

    User->>UI: Open Trash
    UI->>Backend: trashItems
    Backend-->>UI: list of soft-deleted items
    User->>UI: Click Restore on an item
    UI->>Backend: restoreFromTrash(id)
    Backend-->>UI: restored item (removed from list)
    User->>UI: Click Permanent Delete
    UI->>Backend: permanentlyDelete(id)
    Backend-->>UI: true (item removed)
```

## API Surface

| Operation | Kind | Signature | Notes |
|-----------|------|-----------|-------|
| `trashItems` | Query | `trashItems: [TrashItem!]!` | Procurements + banners with `deleted_at IS NOT NULL` |
| `restoreFromTrash` | Mutation | `restoreFromTrash(id: String!): TrashItem!` | Sets `deleted_at = NULL`, returns the revived row |
| `permanentlyDelete` | Mutation | `permanentlyDelete(id: String!): Boolean!` | `DELETE` by primary key |

## UI Flow (desktop)

1. **Open Trash** from the sidebar (`/trash`). The screen loads all soft-deleted items.
2. **Restore** an item to bring it back to its original feature (it becomes active again).
3. **Delete permanently** to irreversibly remove an item. A confirmation dialog is shown before this destructive action.
4. **Empty Trash** permanently deletes every item currently in the list.

`desktop/src/routes/trash/` hosts the screen; the row actions call the mutations above and refetch `trashItems`.

## Related

- [Trash API Reference](/reference/features/trash)
- [Procurement](/guide/features/procurement)
- [Banner](/guide/features/banner)

# Trash API Reference

# Trash Types & DTOs

## Output Types

### TrashItem

Represents a single soft-deleted record in the recycle bin.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `String!` | Compound id `"{type}:{uuid}"`, e.g. `procurement:6f0d2c9a-...` |
| `type` | `String!` | Entity type: `procurement` or `banner` |
| `originalId` | `UUID!` | The underlying entity's UUID |
| `name` | `String!` | Human-readable display name (procurement name / banner title) |
| `deletedAt` | `DateTime!` | When the record was soft-deleted |

Example:
```json
{
  "id": "procurement:6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a",
  "type": "procurement",
  "originalId": "6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a",
  "name": "Jembatan Beton",
  "deletedAt": "2026-02-01T10:30:00Z"
}
```

---

# Trash Queries

> **Authentication required**: All queries need `Authorization: Bearer <token>` and `X-PC-Fingerprint` headers.

## trashItems

Lists every soft-deleted entity (procurements + banners), most recently deleted first.

**Query:**
```graphql
query {
  trashItems {
    id
    type
    originalId
    name
    deletedAt
  }
}
```

**Response:**
```json
{
  "data": {
    "trashItems": [
      {
        "id": "procurement:6f0d2c9a-...",
        "type": "procurement",
        "originalId": "6f0d2c9a-...",
        "name": "Jembatan Beton",
        "deletedAt": "2026-02-01T10:30:00Z"
      }
    ]
  }
}
```

---

# Trash Mutations

> **Authentication required**: All mutations need `Authorization: Bearer <token>` and `X-PC-Fingerprint` headers.

## restoreFromTrash

Restores a soft-deleted entity by clearing its `deleted_at` timestamp. The record becomes active again in its original feature.

**Arguments:**

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `String!` | ✅ | Compound id `"{type}:{uuid}"` |

**Mutation:**
```graphql
mutation {
  restoreFromTrash(id: "procurement:6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a") {
    id
    type
    originalId
    name
    deletedAt
  }
}
```

**Errors:**
- `"Item not found"` — the compound id does not match any soft-deleted record.
- `"Item is not in trash"` — the record exists but is not soft-deleted.
- `"Invalid trash id"` — malformed compound id.

---

## permanentlyDelete

Permanently and irreversibly deletes the entity (hard delete of the underlying row).

**Arguments:**

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `String!` | ✅ | Compound id `"{type}:{uuid}"` |

**Mutation:**
```graphql
mutation {
  permanentlyDelete(id: "procurement:6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a")
}
```

**Response:**
```json
{
  "data": {
    "permanentlyDelete": true
  }
}
```

**Errors:**
- `"Item not found"` — the compound id does not match any record.
- `"Unsupported trash type"` — the id prefix is not `procurement` or `banner`.
- `"Invalid trash id"` — malformed compound id.

> **Warning:** Permanent deletion cannot be undone.

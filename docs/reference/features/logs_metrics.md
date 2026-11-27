# Logs Metrics API Reference

# Logs & Metrics Features Types

## Objects

### SystemMetrics
```graphql
type SystemMetrics {
  memoryMb: Float!
}
```


# Logs & Metrics Features Queries

## `logs`
Fetches a list of up to 20 recent audit actions recorded in Redis.

### Request
```graphql
query ViewAuditLogs {
  logs
}
```

---

## `metrics`
Fetches current container resident memory footprint.

### Request
```graphql
query ViewSystemMetrics {
  metrics {
    memoryMb
  }
}
```

---

## `allActivitiesFiltered`
Fetches activity/audit log entries with optional server-side filters and pagination, newest first.

### Request
```graphql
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
```

### Filter input (`ActivityFilterInput`)
| Field | Type | Description |
|-------|------|-------------|
| `action` | `String` | Filter by action (e.g. `CREATE`, `UPDATE`, `DELETE`). Uppercased server-side. |
| `entityType` | `String` | Filter by entity type (e.g. `Procurement`, `Milestone`). |
| `createdAfter` | `DateTime` | Only entries on/after this time. |
| `createdBefore` | `DateTime` | Only entries on/before this time. |

### Example — filter by action
```graphql
query Deletes {
  allActivitiesFiltered(filter: { action: "DELETE" }) {
    id
    action
    description
    createdAt
  }
}
```


# Logs & Metrics Features Mutations

No direct mutations are defined for system logs or metrics. Audit logs are automatically populated by other mutations (e.g. `createCompany`, `createProcurement`).



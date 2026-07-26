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


# Logs & Metrics Features Mutations

No direct mutations are defined for system logs or metrics. Audit logs are automatically populated by other mutations (e.g. `createTodo`, `createCompany`).



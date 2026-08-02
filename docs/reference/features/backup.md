# Backup API Reference

# Backup & Restore Types

## `BackupStatus`

Enum representing the status of a backup record.

| Value | Description |
|-------|-------------|
| `SUCCESS` | Backup completed successfully |
| `FAILED` | Backup failed — error details stored in `meta` |
| `RESTORED` | Backup was used to restore the database |

## `Backup`

The main backup record type stored in PostgreSQL.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `UUID` | Unique backup identifier |
| `filename` | `String` | Backup file name (e.g. `backup_20260614_120000.json`) |
| `filePath` | `String` | Full path on disk (e.g. `./backups/backup_20260614_120000.json`) |
| `fileSize` | `BigInt` | File size in bytes |
| `status` | `BackupStatus` | Current status |
| `meta` | `JSON` | Metadata (`fileId` for remote backups, error details for failed backups) |
| `remoteUrl` | `String` | ImageKit remote URL when uploaded (nullable) |
| `createdAt` | `DateTime` | When the backup was created |
| `restoredAt` | `DateTime` | When the backup was used for restore (nullable) |

### Example Response

```json
{
  "id": "b0000000-0000-0000-0000-000000000001",
  "filename": "backup_b0000000-0000-0000-0000-000000000001_20260614_120000.json",
  "filePath": "./backups/backup_b0000000-0000-0000-0000-000000000001_20260614_120000.json",
  "fileSize": 245760,
  "status": "SUCCESS",
  "meta": { "fileId": "64f2...", "remote": true },
  "remoteUrl": "https://ik.imagekit.io/your_id/backups/backup_...json",
  "createdAt": "2026-06-14T12:00:00Z",
  "restoredAt": null
}
```

### Failed Backup Example

```json
{
  "id": "b0000000-0000-0000-0000-000000000002",
  "filename": "backup_20260614_123000.json",
  "filePath": "./backups/backup_20260614_123000.json",
  "fileSize": 0,
  "status": "FAILED",
  "meta": {
    "error": {
      "message": "Failed to export tables: connection refused",
      "timestamp": "2026-06-14T12:30:00Z"
    }
  },
  "createdAt": "2026-06-14T12:30:00Z",
  "restoredAt": null
}
```

## `DbDump` (Internal)

Internal struct used for serialization during backup/restore. Not exposed via GraphQL.

| Field | Type | Description |
|-------|------|-------------|
| `contacts` | `Vec<JSON>` | All rows from contacts table |
| `identifiers` | `Vec<JSON>` | All rows from identifiers table |
| `companies` | `Vec<JSON>` | All rows from companies table |
| `officers` | `Vec<JSON>` | All rows from officers table |
| `assets` | `Vec<JSON>` | All rows from assets table |
| `events` | `Vec<JSON>` | All rows from events table |
| `documents` | `Vec<JSON>` | All rows from documents table |
| `activities` | `Vec<JSON>` | All rows from activities table |
| `procurements` | `Vec<JSON>` | All rows from procurements table |
| `tickets` | `Vec<JSON>` | All rows from tickets table |
| `license_keys` | `Vec<JSON>` | All rows from license_keys table |
| `banners` | `Vec<JSON>` | All rows from banners table |
| `banner_views` | `Vec<JSON>` | All rows from banner_views table |


# Backup & Restore Queries

## `backups`
Fetches all backup records ordered by creation date (newest first).

### Request
```graphql
query ListBackups {
  backups {
    id
    filename
    filePath
    fileSize
    status
    meta
    remoteUrl
    createdAt
    restoredAt
  }
}
```

### Response
```json
{
  "data": {
    "backups": [
      {
        "id": "b0000000-0000-0000-0000-000000000001",
        "filename": "backup_20260614_120000.json",
        "filePath": "./backups/backup_20260614_120000.json",
        "fileSize": 245760,
        "status": "SUCCESS",
        "meta": {},
        "createdAt": "2026-06-14T12:00:00Z",
        "restoredAt": null
      },
      {
        "id": "b0000000-0000-0000-0000-000000000002",
        "filename": "backup_20260614_000000.json",
        "filePath": "./backups/backup_20260614_000000.json",
        "fileSize": 0,
        "status": "FAILED",
        "meta": {
          "error": {
            "message": "Failed to export tables: connection refused",
            "timestamp": "2026-06-14T00:00:00Z"
          }
        },
        "createdAt": "2026-06-14T00:00:00Z",
        "restoredAt": null
      }
    ]
  }
}
```

### Filtering by Status

You can filter the response client-side or use GraphQL aliases:

```graphql
query BackupStatuses {
  backups {
    id
    filename
    status
    fileSize
    createdAt
  }
}
```


# Backup & Restore Mutations

## `triggerBackup`
Triggers a manual full database backup. Exports all 10 tables to a JSON file on disk and creates a backup record.

### Request
```graphql
mutation TriggerBackup {
  triggerBackup {
    id
    filename
    filePath
    fileSize
    status
    meta
    createdAt
  }
}
```

### Response (Success)
```json
{
  "data": {
    "triggerBackup": {
      "id": "c0000000-0000-0000-0000-000000000001",
      "filename": "backup_20260614_150000.json",
      "filePath": "./backups/backup_20260614_150000.json",
      "fileSize": 245760,
      "status": "SUCCESS",
      "meta": {},
      "createdAt": "2026-06-14T15:00:00Z"
    }
  }
}
```

### Error Cases
| Error | Cause |
|-------|-------|
| `Failed to create backups directory` | Cannot create `./backups/` folder |
| `Failed to export tables` | Database connection error |
| `Failed to serialize dump` | JSON serialization error |
| `Failed to write backup file` | Disk write permission error |

> **Note**: On failure, a `FAILED` record is still inserted into `backups` table with error details in `meta`.

---

## `restoreBackup`
Restores the database from a specific backup file. This is a **destructive operation** — all existing data will be replaced.

### Request
```graphql
mutation RestoreBackup {
  restoreBackup(id: "c0000000-0000-0000-0000-000000000001")
}
```

### Response (Success)
```json
{
  "data": {
    "restoreBackup": true
  }
}
```

### Restore Process
1. Fetches backup record by `id`
2. Reads the JSON file from disk (`filePath`)
3. Deserializes the JSON to `DbDump`
4. **Truncates all 10 tables** with CASCADE
5. Re-inserts rows in topological order:
   - `contacts` → `identifiers` → `companies` → `officers` → `assets` → `events` → `documents` → `activities` → `procurements` → `tickets`
6. Updates backup status to `RESTORED`
7. Commits the transaction

### Error Cases
| Error | Cause |
|-------|-------|
| `Backup file not found on disk` | JSON file deleted or path changed |
| `Invalid backup file schema` | JSON file corrupted or wrong format |

> **Warning**: This operation is **irreversible**. Always create a fresh backup before restoring.

---

## `deleteBackup`
Deletes a backup record, its local JSON file, and its remote ImageKit file (via the `fileId` in `meta`). The remote and local deletions are best-effort.

### Request
```graphql
mutation DeleteBackup {
  deleteBackup(id: "b0000000-0000-0000-0000-000000000001")
}
```

### Response (Success)
```json
{
  "data": {
    "deleteBackup": true
  }
}
```

### Error Cases
| Error | Cause |
|-------|-------|
| `Backup not found` | No backup record with the given id |

---

## Complete Backup & Restore Workflow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB

    Note over Client,DB: Step 1 — Create Backup
    Client->>API: mutation { triggerBackup }
    API->>DB: Export all tables → JSON file
    DB-->>API: Backup record (id, status)
    API-->>Client: Backup { id: "uuid-1", status: SUCCESS }

    Note over Client,DB: Step 2 — List Backups
    Client->>API: query { backups }
    API->>DB: SELECT * FROM backups
    DB-->>API: List of backups
    API-->>Client: backups[]

    Note over Client,DB: Step 3 — Restore from Backup
    Client->>API: mutation { restoreBackup(id: "uuid-1") }
    API->>DB: TRUNCATE + INSERT from JSON
    DB-->>API: Transaction committed
    API-->>Client: true
```

### JavaScript Example

```javascript
// Step 1: Trigger a backup
const backupResult = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `mutation { triggerBackup { id filename fileSize status } }`
  })
});
const { data } = await backupResult.json();
const backupId = data.triggerBackup.id;
console.log('Backup created:', backupId);

// Step 2: List all backups
const listResult = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query { backups { id filename fileSize status createdAt restoredAt } }`
  })
});
const backups = await listResult.json();
console.log('All backups:', backups.data.backups);

// Step 3: Restore from a backup (DANGER: replaces all data!)
const restoreResult = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `mutation { restoreBackup(id: "${backupId}") }`
  })
});
const restored = await restoreResult.json();
console.log('Restored:', restored.data.restoreBackup); // true
```



# Backup Feature


The Backup & Restore feature provides full database backup and restore capabilities via GraphQL. It exports all PostgreSQL tables to JSON files on disk and supports atomic restore with transactional safety.

## Architecture

```mermaid
graph LR
    subgraph Controller
        A[BackupQuery] --> B[BackupService]
        C[BackupMutation] --> B
    end
    subgraph Service
        B --> D[(PostgreSQL)]
        B --> E[JSON File on Disk]
    end
    subgraph Background
        F[Auto Worker 12h] --> B
    end
```

## Module Structure

| File | Role | Description |
|------|------|-------------|
| `src/features/backup/types.rs` | Types | BackupStatus enum, Backup model, DbDump struct |
| `src/features/backup/service.rs` | Business Logic | Export, serialize, write, restore, background worker |
| `src/features/backup/mod.rs` | GraphQL Resolvers | Query and Mutation resolvers delegating to BackupService |

## Data Flow

### Backup Flow

```mermaid
sequenceDiagram
    participant Client
    participant GQL as GraphQL API
    participant SVC as BackupService
    participant DB as PostgreSQL
    participant FS as File System

    Client->>GQL: mutation { triggerBackup }
    GQL->>SVC: run_backup(pool)
    SVC->>DB: SELECT to_jsonb FROM contacts, companies, tickets, ...
    DB-->>SVC: All table rows as JSON
    SVC->>SVC: Serialize DbDump struct
    SVC->>FS: Write ./backups/backup_YYYYMMDD_HHMMSS.json
    SVC->>DB: INSERT INTO backups (status = success)
    DB-->>SVC: Backup record
    SVC-->>GQL: Backup { id, filename, fileSize, status }
    GQL-->>Client: Backup response
```

### Restore Flow

```mermaid
sequenceDiagram
    participant Client
    participant GQL as GraphQL API
    participant SVC as BackupService
    participant FS as File System
    participant DB as PostgreSQL

    Client->>GQL: mutation { restoreBackup(id: uuid) }
    GQL->>SVC: run_restore(pool, id)
    SVC->>DB: SELECT backup record
    SVC->>FS: Read backup JSON file
    FS-->>SVC: JSON content
    SVC->>SVC: Deserialize to DbDump
    SVC->>DB: BEGIN TRANSACTION
    SVC->>DB: TRUNCATE all tables CASCADE
    loop For each table (topological order)
        SVC->>DB: INSERT rows FROM jsonb_populate_record
    end
    SVC->>DB: UPDATE backups SET status = restored
    SVC->>DB: COMMIT
    DB-->>SVC: Success
    SVC-->>Client: true
```

## Tables Backed Up

| Table | Description |
|-------|-------------|
| `contacts` | Dynamic contact records |
| `identifiers` | Contact identifier mappings |
| `companies` | Company records |
| `officers` | Company officer records |
| `assets` | File asset metadata |
| `events` | Event catalog |
| `documents` | Document records |
| `activities` | Activity logs |
| `procurements` | Procurement records |
| `tickets` | Support tickets |

## Auto Backup

A background worker runs automatically every **12 hours**, creating a backup without user interaction. Failed backups are logged with error details in the `meta` JSONB field.

## Key Capabilities


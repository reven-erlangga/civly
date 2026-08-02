# Backup Feature

The Backup & Restore feature provides full database backup and restore capabilities via GraphQL. It exports all PostgreSQL tables to JSON files on disk, optionally uploads them to **ImageKit** for remote storage, and supports atomic restore with transactional safety. Restore can pull the backup from ImageKit even when the local file is gone.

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
        B --> F[ImageKit Remote]
    end
    subgraph Background
        G[Auto Worker 12h] --> B
    end
```

## Module Structure

| File | Role | Description |
|------|------|-------------|
| `src/features/backup/types.rs` | Types | BackupStatus enum, Backup model, DbDump struct |
| `src/features/backup/service.rs` | Business Logic | Export, serialize, write, upload/download ImageKit, restore, delete, background worker |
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
    participant IK as ImageKit

    Client->>GQL: mutation { triggerBackup }
    GQL->>SVC: run_backup(state)
    SVC->>DB: SELECT to_jsonb FROM contacts, companies, tickets, ...
    DB-->>SVC: All table rows as JSON
    SVC->>SVC: Serialize DbDump struct
    SVC->>FS: Write backups/backup_{uuid}_{timestamp}.json
    SVC->>IK: upload(bytes, folder="backups")  (if configured)
    IK-->>SVC: URL remote
    SVC->>DB: INSERT backups (status=success, remote_url)
    DB-->>SVC: Backup record
    SVC-->>GQL: Backup { id, filename, fileSize, status, remoteUrl }
    GQL-->>Client: Backup response
```

### Restore Flow

```mermaid
sequenceDiagram
    participant Client
    participant GQL as GraphQL API
    participant SVC as BackupService
    participant FS as File System
    participant IK as ImageKit
    participant DB as PostgreSQL

    Client->>GQL: mutation { restoreBackup(id: uuid) }
    GQL->>SVC: run_restore(state, id)
    SVC->>DB: SELECT backup record
    alt Local file exists
        SVC->>FS: Read backup JSON file
    else Local file missing & remote_url present
        SVC->>IK: download(remote_url)
        IK-->>SVC: Backup bytes
    end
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

### Delete Flow

`deleteBackup(id)` removes the record, the local JSON file, and the remote ImageKit file (via the stored `fileId` in `meta`) — all best-effort so a partial remote deletion still completes.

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
| `license_keys` | License/activation keys |
| `banners` | Banner announcements |
| `banner_views` | Banner view tracking |

## Remote Storage (ImageKit)

When `IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_PRIVATE_KEY` are configured, each backup is uploaded to ImageKit under the `backups` folder. The returned URL is stored in `remote_url` and the `fileId` in `meta`. If ImageKit is **not** configured, backups still succeed as local-only (`remote_url = null`).

## Auto Backup

A background worker runs automatically every **12 hours**, creating a backup without user interaction. Failed backups are logged with error details in the `meta` JSONB field.

## Key Capabilities


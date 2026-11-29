# Backup & Restore — Internals

The Backup & Restore feature provides full database backup and restore via GraphQL. It exports all PostgreSQL tables to JSON files on disk, optionally uploads them to **ImageKit** for remote storage, and supports atomic restore with transactional safety. Restore can pull the backup from ImageKit even when the local file is gone.

> Audience: developers. For end-user instructions see [Backup & Restore](/guide/features/backup).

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
| `src/features/backup/tests.rs` | Tests | Service-level backup/restore tests |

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
    SVC->>DB: SELECT to_jsonb FROM contacts, companies, procurements, ...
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

The dump file is named `backup_{uuid}_{YYYYMMDD_HHMMSS}.json` (the UUID keeps concurrent backups from colliding on the same filename). The output directory is `$CARGO_MANIFEST_DIR/backups`, falling back to `./backups` when the env var is unavailable.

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

Rows are re-inserted with `INSERT INTO <table> SELECT * FROM jsonb_populate_record(NULL::<table>, $1)`, so the dump must match the current table shape. `restored_at` is stamped together with `status = restored`.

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
| `banners` | Banner announcements |
| `banner_views` | Banner view tracking |

Restore truncates exactly this set: `procurements, activities, documents, events, assets, officers, companies, identifiers, contacts, banner_views, banners CASCADE`.

## `backups` Table

| Column | Notes |
|--------|-------|
| `id` | UUID, also embedded in the dump filename |
| `filename` | `backup_{uuid}_{timestamp}.json` |
| `file_path` | Absolute path on the server disk |
| `file_size` | Size of the serialized JSON dump |
| `status` | `backup_status` enum (`success`, `failed`, `restored`) |
| `meta` | JSONB — `{ fileId, remote }` on success, `{ remote, uploadError }` on upload failure, `{ error: { message, timestamp } }` on failure |
| `remote_url` | ImageKit URL, `null` when local-only |
| `created_at` | timestamptz |
| `restored_at` | timestamptz, set on restore |

## Remote Storage (ImageKit)

When `IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_PRIVATE_KEY` are configured, each backup is uploaded to ImageKit under the `backups` folder. The returned URL is stored in `remote_url` and the `fileId` in `meta`. If ImageKit is **not** configured, backups still succeed as local-only (`remote_url = null`).

## Auto Backup

A background worker runs automatically every **12 hours** (`Duration::from_secs(43200)`), creating a backup without user interaction. Failed backups are logged with error details in the `meta` JSONB field.

## API Surface

| Operation | Kind | Signature | Notes |
|-----------|------|-----------|-------|
| `backups` | Query | `backups: [Backup!]!` | List backup records, newest first |
| `triggerBackup` | Mutation | `triggerBackup: Backup!` | Run a backup immediately |
| `restoreBackup` | Mutation | `restoreBackup(id: UUID!): Boolean!` | Atomic restore inside one transaction |
| `deleteBackup` | Mutation | `deleteBackup(id: UUID!): Boolean!` | Record + local file + remote file |

`Backup` exposes `id`, `filename`, `filePath`, `fileSize`, `status`, `meta`, `remoteUrl`, `createdAt`, `restoredAt`.

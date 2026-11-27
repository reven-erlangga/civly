# Fitur Backup


Fitur Backup & Restore menyediakan kemampuan backup dan restore database lengkap via GraphQL. Meng-ekspor semua tabel PostgreSQL ke file JSON di disk, mengunggahnya ke **ImageKit** untuk penyimpanan remote (opsional), dan mendukung restore atomik dengan keamanan transaksional. Restore dapat mengambil backup dari ImageKit meski file lokal sudah hilang.

## Arsitektur

```mermaid
graph LR
    subgraph Controller
        A[BackupQuery] --> B[BackupService]
        C[BackupMutation] --> B
    end
    subgraph Service
        B --> D[(PostgreSQL)]
        B --> E[File JSON di Disk]
    end
    subgraph Background
        F[Auto Worker 12j] --> B
    end
```

## Struktur Modul

| File | Peran | Deskripsi |
|------|-------|-----------|
| `src/features/backup/types.rs` | Tipe | Enum BackupStatus, model Backup, struct DbDump |
| `src/features/backup/service.rs` | Logika Bisnis | Export, serialize, write, restore, background worker |
| `src/features/backup/mod.rs` | GraphQL Resolver | Query dan Mutation resolver yang mendelegasikan ke BackupService |

## Aliran Data

### Alur Backup

```mermaid
sequenceDiagram
    participant Client
    participant GQL as GraphQL API
    participant SVC as BackupService
    participant DB as PostgreSQL
    participant FS as File System

    Client->>GQL: mutation { triggerBackup }
    GQL->>SVC: run_backup(pool)
    SVC->>DB: SELECT to_jsonb FROM contacts, companies, procurements, ...
    DB-->>SVC: Semua baris tabel sebagai JSON
    SVC->>SVC: Serialize struct DbDump
    SVC->>FS: Tulis ./backups/backup_YYYYMMDD_HHMMSS.json
    SVC->>DB: INSERT INTO backups (status = success)
    DB-->>SVC: Record backup
    SVC-->>GQL: Backup { id, filename, fileSize, status }
    GQL-->>Client: Respons Backup
```

### Alur Restore

```mermaid
sequenceDiagram
    participant Client
    participant GQL as GraphQL API
    participant SVC as BackupService
    participant FS as File System
    participant DB as PostgreSQL

    Client->>GQL: mutation { restoreBackup(id: uuid) }
    GQL->>SVC: run_restore(pool, id)
    SVC->>DB: SELECT record backup
    SVC->>FS: Baca file JSON backup
    FS-->>SVC: Konten JSON
    SVC->>SVC: Deserialize ke DbDump
    SVC->>DB: BEGIN TRANSACTION
    SVC->>DB: TRUNCATE semua tabel CASCADE
    loop Untuk setiap tabel (urutan topologis)
        SVC->>DB: INSERT rows FROM jsonb_populate_record
    end
    SVC->>DB: UPDATE backups SET status = restored
    SVC->>DB: COMMIT
    DB-->>SVC: Sukses
    SVC-->>Client: true
```

## Tabel yang Di-backup

| Tabel | Deskripsi |
|-------|-----------|
| `contacts` | Record kontak dinamis |
| `identifiers` | Pemetaan identifier kontak |
| `companies` | Record perusahaan |
| `officers` | Record officer perusahaan |
| `assets` | Metadata aset file |
| `events` | Katalog event |
| `documents` | Record dokumen |
| `activities` | Log aktivitas |
| `procurements` | Record procurement |
| `tickets` | Tiket dukungan |

## Auto Backup

Background worker berjalan otomatis setiap **12 jam**, membuat backup tanpa interaksi user. Backup yang gagal dicatat dengan detail error di field JSONB `meta`.

## Kemampuan Utama


# Backup & Restore — Internal

Fitur Backup & Restore menyediakan backup dan restore database lengkap via GraphQL. Semua tabel PostgreSQL diekspor ke file JSON di disk, opsional diunggah ke **ImageKit** untuk penyimpanan remote, dan restore bersifat atomik dengan keamanan transaksional. Restore tetap bisa mengambil backup dari ImageKit meski file lokal sudah hilang.

> Audiens: developer. Untuk panduan pengguna lihat [Backup & Restore](/id/guide/features/backup).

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
        B --> F[ImageKit Remote]
    end
    subgraph Background
        G[Auto Worker 12j] --> B
    end
```

## Struktur Modul

| File | Peran | Deskripsi |
|------|-------|-----------|
| `src/features/backup/types.rs` | Tipe | Enum BackupStatus, model Backup, struct DbDump |
| `src/features/backup/service.rs` | Logika Bisnis | Export, serialize, write, upload/download ImageKit, restore, delete, background worker |
| `src/features/backup/mod.rs` | GraphQL Resolver | Query dan Mutation resolver yang mendelegasikan ke BackupService |
| `src/features/backup/tests.rs` | Test | Test level service untuk backup/restore |

## Aliran Data

### Alur Backup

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
    DB-->>SVC: Semua baris tabel sebagai JSON
    SVC->>SVC: Serialize struct DbDump
    SVC->>FS: Tulis backups/backup_{uuid}_{timestamp}.json
    SVC->>IK: upload(bytes, folder="backups")  (jika dikonfigurasi)
    IK-->>SVC: URL remote
    SVC->>DB: INSERT backups (status=success, remote_url)
    DB-->>SVC: Record backup
    SVC-->>GQL: Backup { id, filename, fileSize, status, remoteUrl }
    GQL-->>Client: Respons Backup
```

Nama file dump adalah `backup_{uuid}_{YYYYMMDD_HHMMSS}.json` (UUID mencegah tabrakan nama file saat backup berjalan bersamaan). Direktori output adalah `$CARGO_MANIFEST_DIR/backups`, dengan fallback `./backups` bila environment variable tersebut tidak tersedia.

### Alur Restore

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
    SVC->>DB: SELECT record backup
    alt File lokal ada
        SVC->>FS: Baca file JSON backup
    else File lokal hilang & remote_url tersedia
        SVC->>IK: download(remote_url)
        IK-->>SVC: Byte backup
    end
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

Baris dimasukkan ulang dengan `INSERT INTO <table> SELECT * FROM jsonb_populate_record(NULL::<table>, $1)`, sehingga dump harus sesuai bentuk tabel saat ini. `restored_at` diisi bersamaan dengan `status = restored`.

### Alur Delete

`deleteBackup(id)` menghapus record, file JSON lokal, dan file remote di ImageKit (via `fileId` yang tersimpan di `meta`) — semuanya best-effort sehingga kegagalan penghapusan remote tidak membatalkan proses.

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
| `banners` | Pengumuman banner |
| `banner_views` | Pelacakan view banner |

Restore mem-truncate tepat set ini: `procurements, activities, documents, events, assets, officers, companies, identifiers, contacts, banner_views, banners CASCADE`.

## Tabel `backups`

| Kolom | Catatan |
|-------|---------|
| `id` | UUID, juga dipakai di nama file dump |
| `filename` | `backup_{uuid}_{timestamp}.json` |
| `file_path` | Path absolut di disk server |
| `file_size` | Ukuran dump JSON hasil serialisasi |
| `status` | Enum `backup_status` (`success`, `failed`, `restored`) |
| `meta` | JSONB — `{ fileId, remote }` saat sukses, `{ remote, uploadError }` saat upload gagal, `{ error: { message, timestamp } }` saat gagal |
| `remote_url` | URL ImageKit, `null` bila local-only |
| `created_at` | timestamptz |
| `restored_at` | timestamptz, diisi saat restore |

## Penyimpanan Remote (ImageKit)

Bila `IMAGEKIT_PUBLIC_KEY` dan `IMAGEKIT_PRIVATE_KEY` dikonfigurasi, setiap backup diunggah ke ImageKit di folder `backups`. URL yang dikembalikan disimpan di `remote_url` dan `fileId` di `meta`. Jika ImageKit **tidak** dikonfigurasi, backup tetap berhasil sebagai local-only (`remote_url = null`).

## Auto Backup

Background worker berjalan otomatis setiap **12 jam** (`Duration::from_secs(43200)`), membuat backup tanpa interaksi user. Backup yang gagal dicatat dengan detail error di field JSONB `meta`.

## Permukaan API

| Operasi | Jenis | Signature | Catatan |
|---------|-------|-----------|---------|
| `backups` | Query | `backups: [Backup!]!` | Daftar record backup, terbaru dulu |
| `triggerBackup` | Mutation | `triggerBackup: Backup!` | Jalankan backup segera |
| `restoreBackup` | Mutation | `restoreBackup(id: UUID!): Boolean!` | Restore atomik dalam satu transaksi |
| `deleteBackup` | Mutation | `deleteBackup(id: UUID!): Boolean!` | Record + file lokal + file remote |

`Backup` mengekspos `id`, `filename`, `filePath`, `fileSize`, `status`, `meta`, `remoteUrl`, `createdAt`, `restoredAt`.

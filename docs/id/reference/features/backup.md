# Backup API Reference

# Tipe Backup & Restore

## `BackupStatus`

Enum yang merepresentasikan status record backup.

| Nilai | Deskripsi |
|-------|-----------|
| `SUCCESS` | Backup selesai dengan sukses |
| `FAILED` | Backup gagal — detail error disimpan di `meta` |
| `RESTORED` | Backup digunakan untuk restore database |

## `Backup`

Tipe record backup utama yang disimpan di PostgreSQL.

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `id` | `UUID` | Identifier backup unik |
| `filename` | `String` | Nama file backup (mis. `backup_20260614_120000.json`) |
| `filePath` | `String` | Path lengkap di disk (mis. `./backups/backup_20260614_120000.json`) |
| `fileSize` | `BigInt` | Ukuran file dalam bytes |
| `status` | `BackupStatus` | Status saat ini |
| `meta` | `JSON` | Metadata (detail error untuk backup gagal) |
| `createdAt` | `DateTime` | Kapan backup dibuat |
| `restoredAt` | `DateTime` | Kapan backup digunakan untuk restore (nullable) |

### Contoh Respons

```json
{
  "id": "b0000000-0000-0000-0000-000000000001",
  "filename": "backup_20260614_120000.json",
  "filePath": "./backups/backup_20260614_120000.json",
  "fileSize": 245760,
  "status": "SUCCESS",
  "meta": {},
  "createdAt": "2026-06-14T12:00:00Z",
  "restoredAt": null
}
```

### Contoh Backup Gagal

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

Struct internal yang digunakan untuk serialisasi saat backup/restore. Tidak diekspos via GraphQL.

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `contacts` | `Vec<JSON>` | Semua baris dari tabel contacts |
| `identifiers` | `Vec<JSON>` | Semua baris dari tabel identifiers |
| `companies` | `Vec<JSON>` | Semua baris dari tabel companies |
| `officers` | `Vec<JSON>` | Semua baris dari tabel officers |
| `assets` | `Vec<JSON>` | Semua baris dari tabel assets |
| `events` | `Vec<JSON>` | Semua baris dari tabel events |
| `documents` | `Vec<JSON>` | Semua baris dari tabel documents |
| `activities` | `Vec<JSON>` | Semua baris dari tabel activities |
| `procurements` | `Vec<JSON>` | Semua baris dari tabel procurements |
| `tickets` | `Vec<JSON>` | Semua baris dari tabel tickets |


# Query Backup & Restore

## `backups`
Mengambil semua record backup diurutkan berdasarkan tanggal pembuatan (terbaru dulu).

### Permintaan (Request)
```graphql
query ListBackups {
  backups {
    id
    filename
    filePath
    fileSize
    status
    meta
    createdAt
    restoredAt
  }
}
```

### Respons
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

### Filter Berdasarkan Status

Anda bisa memfilter respons di sisi client atau menggunakan alias GraphQL:

```graphql
query StatusBackup {
  backups {
    id
    filename
    status
    fileSize
    createdAt
  }
}
```


# Mutasi Backup & Restore

## `triggerBackup`
Memicu backup database manual. Meng-ekspor semua 10 tabel ke file JSON di disk dan membuat record backup.

### Permintaan (Request)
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

### Respons (Sukses)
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

### Kasus Error
| Error | Penyebab |
|-------|----------|
| `Failed to create backups directory` | Tidak bisa membuat folder `./backups/` |
| `Failed to export tables` | Error koneksi database |
| `Failed to serialize dump` | Error serialisasi JSON |
| `Failed to write backup file` | Error izin tulis disk |

> **Catatan**: Saat gagal, record `FAILED` tetap dimasukkan ke tabel `backups` dengan detail error di `meta`.

---

## `restoreBackup`
Restore database dari file backup tertentu. Ini adalah **operasi destruktif** — semua data yang ada akan diganti.

### Permintaan (Request)
```graphql
mutation RestoreBackup {
  restoreBackup(id: "c0000000-0000-0000-0000-000000000001")
}
```

### Respons (Sukses)
```json
{
  "data": {
    "restoreBackup": true
  }
}
```

### Proses Restore
1. Ambil record backup berdasarkan `id`
2. Baca file JSON dari disk (`filePath`)
3. Deserialize JSON ke `DbDump`
4. **Truncate semua 10 tabel** dengan CASCADE
5. Insert ulang baris dengan urutan topologis:
   - `contacts` → `identifiers` → `companies` → `officers` → `assets` → `events` → `documents` → `activities` → `procurements` → `tickets`
6. Update status backup ke `RESTORED`
7. Commit transaksi

### Kasus Error
| Error | Penyebab |
|-------|----------|
| `Backup file not found on disk` | File JSON terhapus atau path berubah |
| `Invalid backup file schema` | File JSON rusak atau format salah |

> **Peringatan**: Operasi ini **tidak bisa dibatalkan**. Selalu buat backup baru sebelum melakukan restore.

---

## Alur Lengkap Backup & Restore

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB

    Note over Client,DB: Step 1 — Buat Backup
    Client->>API: mutation { triggerBackup }
    API->>DB: Export semua tabel → file JSON
    DB-->>API: Record backup (id, status)
    API-->>Client: Backup { id: "uuid-1", status: SUCCESS }

    Note over Client,DB: Step 2 — Daftar Backup
    Client->>API: query { backups }
    API->>DB: SELECT * FROM backups
    DB-->>API: Daftar backup
    API-->>Client: backups[]

    Note over Client,DB: Step 3 — Restore dari Backup
    Client->>API: mutation { restoreBackup(id: "uuid-1") }
    API->>DB: TRUNCATE + INSERT dari JSON
    DB-->>API: Transaksi committed
    API-->>Client: true
```

### Contoh JavaScript

```javascript
// Step 1: Trigger backup
const backupResult = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `mutation { triggerBackup { id filename fileSize status } }`
  })
});
const { data } = await backupResult.json();
const backupId = data.triggerBackup.id;
console.log('Backup dibuat:', backupId);

// Step 2: Daftar semua backup
const listResult = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query { backups { id filename fileSize status createdAt restoredAt } }`
  })
});
const backups = await listResult.json();
console.log('Semua backup:', backups.data.backups);

// Step 3: Restore dari backup (BAHAYA: mengganti semua data!)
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



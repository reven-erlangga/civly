# Referensi API Auto-Updater

# Tipe Rilis

## `Release`

Record rilis yang disimpan di tabel `releases`, dilayani ke Tauri updater.

| Field | Tipe | Deskripsi |
|-------|------|-------------|
| `id` | `UUID` | Identifier rilis unik |
| `version` | `String` | String versi (misal `1.0.1`) |
| `notes` | `String` | Changelog / catatan rilis (nullable) |
| `platform` | `String` | Target triple Tauri (misal `darwin-aarch64`, `windows-x86_64`) |
| `url` | `String` | URL unduhan installer (asset GitHub Release, dsb.) |
| `signature` | `String` | Isi minisign `.sig` |
| `isActive` | `Boolean` | Apakah rilis dilayani ke klien |
| `createdAt` | `DateTime` | Waktu rilis dibuat |
| `updatedAt` | `DateTime` | Waktu rilis diperbarui |

## `CreateReleaseInput`

Input object untuk `createRelease`.

| Field | Tipe | Deskripsi |
|-------|------|-------------|
| `version` | `String` | String versi (wajib) |
| `notes` | `String` | Changelog (nullable) |
| `platform` | `String` | Target triple (wajib) |
| `url` | `String` | URL installer (wajib) |
| `signature` | `String` | Signature minisign (wajib) |
| `isActive` | `Boolean` | Default `true` jika dikosongkan |

# Query Rilis

## `releases`
Mengambil semua rilis, terbaru dahulu.

### Request
```graphql
query Releases {
  releases {
    id
    version
    notes
    platform
    url
    signature
    isActive
    createdAt
    updatedAt
  }
}
```

### Response
```json
{
  "data": {
    "releases": [
      {
        "id": "r0000000-0000-0000-0000-000000000001",
        "version": "1.1.0",
        "notes": "Perbaikan bug",
        "platform": "darwin-aarch64",
        "url": "https://github.com/user/repo/releases/download/v1.1.0/app.dmg",
        "signature": "dW50cnVzdGVkIGNvbW1lbnQ6...",
        "isActive": true,
        "createdAt": "2026-08-02T00:00:00Z",
        "updatedAt": "2026-08-02T00:00:00Z"
      }
    ]
  }
}
```

# Mutation Rilis

## `createRelease`
Mempublikasikan rilis baru. Memerlukan token valid (`TokenGuard`).

### Request
```graphql
mutation CreateRelease {
  createRelease(input: {
    version: "1.1.0"
    notes: "Perbaikan bug"
    platform: "darwin-aarch64"
    url: "https://github.com/user/repo/releases/download/v1.1.0/app.dmg"
    signature: "dW50cnVzdGVkIGNvbW1lbnQ6..."
    isActive: true
  }) {
    id
    version
    platform
    url
    isActive
  }
}
```

### Response
```json
{
  "data": {
    "createRelease": {
      "id": "r0000000-0000-0000-0000-000000000001",
      "version": "1.1.0",
      "platform": "darwin-aarch64",
      "url": "https://github.com/user/repo/releases/download/v1.1.0/app.dmg",
      "isActive": true
    }
  }
}
```

## `deleteRelease`
Menghapus rilis berdasarkan id. Mengembalikan `true` jika ada baris yang dihapus, `false` jika id tidak ada.

### Request
```graphql
mutation DeleteRelease {
  deleteRelease(id: "r0000000-0000-0000-0000-000000000001")
}
```

### Response
```json
{
  "data": {
    "deleteRelease": true
  }
}
```

# Endpoint Update (Tauri)

## `GET /api/update/{target}/{current_version}`

Endpoint publik yang dipakai `@tauri-apps/plugin-updater`. Tidak perlu autentikasi.

- `target` — target triple Tauri, misal `darwin-aarch64`
- `current_version` — versi yang terpasang di klien

### Response — Update Tersedia (`200`)
```json
{
  "version": "1.1.0",
  "notes": "Perbaikan bug",
  "pub_date": "2026-08-02T00:00:00Z",
  "platforms": {
    "darwin-aarch64": {
      "url": "https://github.com/user/repo/releases/download/v1.1.0/app.dmg",
      "signature": "dW50cnVzdGVkIGNvbW1lbnQ6..."
    }
  }
}
```

### Response — Sudah Terbaru (`204 No Content`)
Tidak ada body saat tidak ada rilis yang lebih baru dari `current_version`.

### Perbandingan Versi
Bagian bertitik dibandingkan secara numerik (`1.10.0` > `1.9.0`). Hanya rilis aktif yang lebih baru dari versi klien yang dikembalikan.

# Referensi API Trash

# Tipe & DTO Trash

## Tipe Output

### TrashItem

Mewakili satu data soft-deleted di keranjang sampah.

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `id` | `String!` | Id gabungan `"{type}:{uuid}"`, mis. `procurement:6f0d2c9a-...` |
| `type` | `String!` | Tipe entitas: `procurement` atau `banner` |
| `originalId` | `UUID!` | UUID entitas aslinya |
| `name` | `String!` | Nama tampilan (nama procurement / judul banner) |
| `deletedAt` | `DateTime!` | Waktu data di-soft-delete |

Contoh:
```json
{
  "id": "procurement:6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a",
  "type": "procurement",
  "originalId": "6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a",
  "name": "Jembatan Beton",
  "deletedAt": "2026-02-01T10:30:00Z"
}
```

---

# Query Trash

> **Autentikasi wajib**: Semua query membutuhkan header `Authorization: Bearer <token>` dan `X-PC-Fingerprint`.

## trashItems

Menampilkan semua entitas yang soft-deleted (procurement + banner), diurutkan dari yang paling baru dihapus.

**Query:**
```graphql
query {
  trashItems {
    id
    type
    originalId
    name
    deletedAt
  }
}
```

**Response:**
```json
{
  "data": {
    "trashItems": [
      {
        "id": "procurement:6f0d2c9a-...",
        "type": "procurement",
        "originalId": "6f0d2c9a-...",
        "name": "Jembatan Beton",
        "deletedAt": "2026-02-01T10:30:00Z"
      }
    ]
  }
}
```

---

# Mutasi Trash

> **Autentikasi wajib**: Semua mutasi membutuhkan header `Authorization: Bearer <token>` dan `X-PC-Fingerprint`.

## restoreFromTrash

Memulihkan entitas yang soft-deleted dengan menghapus stempel `deleted_at`. Data kembali aktif di fitur aslinya.

**Argumen:**

| Argumen | Tipe | Wajib | Deskripsi |
|---------|------|-------|-----------|
| `id` | `String!` | ✅ | Id gabungan `"{type}:{uuid}"` |

**Mutasi:**
```graphql
mutation {
  restoreFromTrash(id: "procurement:6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a") {
    id
    type
    originalId
    name
    deletedAt
  }
}
```

**Error:**
- `"Item not found"` — id gabungan tidak cocok dengan data soft-deleted.
- `"Item is not in trash"` — data ada tapi tidak soft-deleted.
- `"Invalid trash id"` — id gabungan tidak valid.

---

## permanentlyDelete

Menghapus entitas secara permanen (hard delete baris aslinya).

**Argumen:**

| Argumen | Tipe | Wajib | Deskripsi |
|---------|------|-------|-----------|
| `id` | `String!` | ✅ | Id gabungan `"{type}:{uuid}"` |

**Mutasi:**
```graphql
mutation {
  permanentlyDelete(id: "procurement:6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a")
}
```

**Response:**
```json
{
  "data": {
    "permanentlyDelete": true
  }
}
```

**Error:**
- `"Item not found"` — id gabungan tidak cocok dengan data apa pun.
- `"Unsupported trash type"` — prefiks id bukan `procurement` atau `banner`.
- `"Invalid trash id"` — id gabungan tidak valid.

> **Peringatan:** Penghapusan permanen tidak bisa dibatalkan.

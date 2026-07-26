# Sticky Note API Reference

# Tipe & Skema Catatan Tempel (Sticky Note)

Tipe GraphQL dan skema database untuk fitur Sticky Note.

## StickyNote
Objek GraphQL yang merepresentasikan catatan tempel:
- `id`: `UUID!`
- `licenseKeyId`: `UUID!`
- `title`: `String!`
- `content`: `String!`
- `color`: `String` (Nullable)
- `createdAt`: `DateTime!`
- `updatedAt`: `DateTime!`

> `licenseKeyId` diekstrak otomatis dari JWT token. Client tidak perlu menyediakannya.

## CreateStickyNoteInput
Input untuk membuat catatan tempel baru (tanpa `licenseKeyId` — diambil dari token):
- `title`: `String!`
- `content`: `String!`
- `color`: `String` (Opsional)

## UpdateStickyNoteInput
Input untuk memperbarui catatan tempel yang sudah ada:
- `id`: `UUID!`
- `title`: `String` (Opsional)
- `content`: `String` (Opsional)
- `color`: `String` (Opsional)

## Skema Database

### sticky_notes
Menyimpan data catatan tempel yang terikat ke aktivasi lisensi.
- `id`: `UUID` (Primary Key)
- `license_key_id`: `UUID` (Foreign Key referencing `license_keys.id`)
- `title`: `VARCHAR(255)`
- `content`: `TEXT`
- `color`: `VARCHAR(50)`
- `created_at`: `TIMESTAMPTZ`
- `updated_at`: `TIMESTAMPTZ`
# Tipe & Skema Catatan Tempel (Sticky Note)

Tipe GraphQL dan skema database untuk fitur Sticky Note.

## StickyNote
Objek GraphQL yang merepresentasikan catatan tempel:
- `id`: `UUID!`
- `licenseKeyId`: `UUID!`
- `title`: `String!`
- `content`: `String!`
- `color`: `String` (Bisa null)
- `createdAt`: `DateTime!`
- `updatedAt`: `DateTime!`

## Skema Database

### sticky_notes
Menyimpan data catatan tempel yang terikat ke aktivasi lisensi.
- `id`: `UUID` (Primary Key)
- `license_key_id`: `UUID` (Foreign Key referencing `license_keys.id`)
- `title`: `VARCHAR(255)`
- `content`: `TEXT`
- `color`: `VARCHAR(50)`
- `created_at`: `TIMESTAMPTZ`
- `updated_at`: `TIMESTAMPTZ`


# Query Catatan Tempel (Sticky Note)

Query GraphQL yang berkaitan dengan catatan tempel.

## listStickyNotes
Mendapatkan semua catatan tempel untuk lisensi yang terautentikasi, diurutkan dari yang terbaru. `licenseKeyId` diekstrak otomatis dari JWT token — tanpa perlu parameter.

```graphql
query {
  listStickyNotes(limit: 5) {
    id
    licenseKeyId
    title
    content
    color
    createdAt
    updatedAt
  }
}
```

### Parameter
- `limit`: `Int` (Opsional) — jumlah maksimal catatan yang dikembalikan

### Autentikasi
Memerlukan header `Authorization: Bearer <token>`. Mengembalikan error `UNAUTHENTICATED` jika tidak ada atau tidak valid.
# Query Catatan Tempel (Sticky Note)

Query GraphQL yang berkaitan dengan catatan tempel.

## listStickyNotes
Mendapatkan semua catatan tempel yang terikat pada aktivasi terdaftar (`licenseKeyId`), diurutkan dari yang terbaru. Mendukung parameter opsional `limit`.

```graphql
query {
  listStickyNotes(
    licenseKeyId: "00000000-0000-0000-0000-000000000001",
    limit: 5
  ) {
    id
    licenseKeyId
    title
    content
    color
    createdAt
    updatedAt
  }
}
```


# Mutasi Catatan Tempel (Sticky Note)

Mutasi GraphQL untuk membuat, memperbarui, dan menghapus catatan tempel.

Semua mutasi memerlukan header `Authorization: Bearer <token>` dan terbatas pada lisensi yang terautentikasi.

## createStickyNote
Membuat catatan tempel baru. `licenseKeyId` diekstrak otomatis dari JWT token.

```graphql
mutation {
  createStickyNote(input: {
    title: "Pemeriksaan Milestone Proyek",
    content: "Verifikasi cetak biru struktur pada Senin pagi.",
    color: "#ffeef8"
  }) {
    id
    licenseKeyId
    title
    content
    color
    createdAt
  }
}
```

### Parameter
- `title`: `String!` — judul catatan
- `content`: `String!` — isi catatan
- `color`: `String` (Opsional) — kode warna hex

## updateStickyNote
Memperbarui judul, konten, atau warna catatan tempel yang sudah ada. Hanya diizinkan jika catatan milik lisensi yang terautentikasi.

```graphql
mutation {
  updateStickyNote(input: {
    id: "00000000-0000-0000-0000-000000000010",
    title: "Pembaruan Pemeriksaan Milestone",
    content: "Cetak biru diverifikasi. Langkah berikutnya adalah pengecoran beton.",
    color: "#eafaf1"
  }) {
    id
    title
    content
    color
    updatedAt
  }
}
```

## deleteStickyNote
Menghapus catatan tempel yang ada berdasarkan ID-nya. Hanya diizinkan jika catatan milik lisensi yang terautentikasi.

```graphql
mutation {
  deleteStickyNote(id: "00000000-0000-0000-0000-000000000010")
}
```
# Mutasi Catatan Tempel (Sticky Note)

Mutasi GraphQL untuk membuat, memperbarui, dan menghapus catatan tempel.

## createStickyNote
Membuat catatan tempel baru yang terhubung ke aktivasi terdaftar (`licenseKeyId`).

```graphql
mutation {
  createStickyNote(input: {
    licenseKeyId: "00000000-0000-0000-0000-000000000001",
    title: "Pemeriksaan Milestone Proyek",
    content: "Verifikasi cetak biru struktur pada Senin pagi.",
    color: "#ffeef8"
  }) {
    id
    licenseKeyId
    title
    content
    color
    createdAt
  }
}
```

## updateStickyNote
Memperbarui judul, konten, atau warna catatan tempel yang sudah ada.

```graphql
mutation {
  updateStickyNote(input: {
    id: "00000000-0000-0000-0000-000000000010",
    title: "Pembaruan Pemeriksaan Milestone",
    content: "Cetak biru diverifikasi. Langkah berikutnya adalah pengecoran beton.",
    color: "#eafaf1"
  }) {
    id
    title
    content
    color
    updatedAt
  }
}
```

## deleteStickyNote
Menghapus catatan tempel yang ada berdasarkan ID-nya.

```graphql
mutation {
  deleteStickyNote(id: "00000000-0000-0000-0000-000000000010")
}
```



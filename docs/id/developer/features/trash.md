# Trash (Keranjang Sampah) — Internal

Entitas yang didukung di-**soft-delete** (stempel waktu `deleted_at` diisi) alih-alih dihapus permanen, lalu muncul di layar Trash untuk bisa **dipulihkan** atau **dihapus permanen**.

> Audiens: developer. Untuk panduan pengguna lihat [Trash](/id/guide/features/trash).

## Cara Kerja

```mermaid
flowchart LR
    A[Pengguna menghapus data] --> B[Soft-delete set deleted_at]
    B --> C[Muncul di daftar Trash]
    C --> D{Tindakan}
    D -->|Pulihkan| E[Hapus deleted_at]
    D -->|Hapus permanen| F[Hapus baris permanen]
```

- **Hapus** di fitur utama melakukan **soft delete**: baris tetap tersimpan tapi ditandai terhapus.
- Layar Trash menampilkan semua data yang soft-deleted.
- **Pulihkan** menghapus tanda deleted agar data aktif kembali.
- **Hapus permanen** menghapus baris secara permanen.

## Struktur Modul

| File | Peran | Deskripsi |
|------|-------|-----------|
| `src/features/trash/types.rs` | Tipe | `TrashItem` (`id`, `type`, `originalId`, `name`, `deletedAt`) |
| `src/features/trash/service.rs` | Logika Bisnis | Menggabungkan baris soft-deleted, mem-parse id gabungan, restore / hard delete |
| `src/features/trash/mod.rs` | GraphQL Resolver | `trashItems`, `restoreFromTrash`, `permanentlyDelete` |
| `src/features/trash/tests.rs` | Test | Cakupan restore dan hapus permanen per entitas |

## Yang Termasuk di Trash

| Entitas | Sumber | Pulihkan | Hapus permanen |
|---------|--------|----------|----------------|
| Procurement | tabel `procurements` | ✅ | ✅ |
| Banner | tabel `banners` | ✅ | ✅ |

> Hanya entitas yang mendukung soft-delete (`deleted_at`) yang muncul di Trash. Tipe entitas lain dihapus permanen di sumbernya dan tidak muncul di sini.

Kedua sumber di-query dengan `Column::DeletedAt.is_not_null()` dan diurutkan `deleted_at DESC`, sehingga item yang paling baru dihapus muncul pertama.

## Identitas Item Trash

Setiap item trash menggunakan **id gabungan** dengan format `<type>:<uuid>`:

```
procurement:6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a
banner:a1b2c3d4-0000-4000-8000-000000000000
```

Ini memungkinkan satu layar Trash mengelola banyak tipe entitas tanpa tabrakan id. Service memisahkan pada `:` — prefix memilih entity SeaORM (`procurement` / `banner`), sisanya di-parse sebagai primary key UUID.

## Alur Pengguna

```mermaid
sequenceDiagram
    participant User
    participant UI as Layar Trash
    participant Backend

    User->>UI: Buka Trash
    UI->>Backend: trashItems
    Backend-->>UI: daftar item soft-deleted
    User->>UI: Klik Pulihkan pada item
    UI->>Backend: restoreFromTrash(id)
    Backend-->>UI: item dipulihkan (hilang dari daftar)
    User->>UI: Klik Hapus Permanen
    UI->>Backend: permanentlyDelete(id)
    Backend-->>UI: true (item dihapus)
```

## Permukaan API

| Operasi | Jenis | Signature | Catatan |
|---------|-------|-----------|---------|
| `trashItems` | Query | `trashItems: [TrashItem!]!` | Procurement + banner dengan `deleted_at IS NOT NULL` |
| `restoreFromTrash` | Mutation | `restoreFromTrash(id: String!): TrashItem!` | Set `deleted_at = NULL`, mengembalikan baris yang aktif lagi |
| `permanentlyDelete` | Mutation | `permanentlyDelete(id: String!): Boolean!` | `DELETE` berdasarkan primary key |

## Alur UI (desktop)

1. **Buka Trash** dari sidebar (`/trash`). Layar memuat semua item yang soft-deleted.
2. **Pulihkan** item untuk mengembalikannya ke fitur aslinya (menjadi aktif kembali).
3. **Hapus permanen** untuk menghapus item secara permanen. Dialog konfirmasi ditampilkan sebelum tindakan destruktif ini.
4. **Kosongkan Trash** menghapus permanen setiap item yang ada di daftar.

`desktop/src/routes/trash/` berisi layar Trash; aksi per baris memanggil mutation di atas lalu me-refetch `trashItems`.

## Terkait

- [Referensi API Trash](/id/reference/features/trash)
- [Internal Procurement](/id/guide/features/procurement)
- [Banner](/id/guide/features/banner)

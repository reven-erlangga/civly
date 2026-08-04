# Trash (Keranjang Sampah)

Fitur **Trash** memberi pengguna jaring pengaman untuk data yang terhapus secara tidak sengaja. Daripada menghancurkan data permanen, entitas yang didukung di-**soft-delete** (stempel waktu `deleted_at` diisi), lalu muncul di layar Trash di mana pengguna berwenang bisa **memulihkan** atau **menghapus permanen**.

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

## Yang Termasuk di Trash

| Entitas | Sumber | Pulihkan | Hapus permanen |
|---------|--------|----------|----------------|
| Procurement (termasuk proyek) | tabel `procurements` | ✅ | ✅ |
| Banner | tabel `banners` | ✅ | ✅ |

> Hanya entitas yang mendukung soft-delete (`deleted_at`) yang muncul di Trash. Tipe entitas lain dihapus permanen di sumbernya dan tidak muncul di sini.

## Identitas Item Trash

Setiap item trash menggunakan **id gabungan** dengan format `<type>:<uuid>`:

```
procurement:6f0d2c9a-6b6c-4a2b-9a1a-3f3e7c2d1b0a
banner:a1b2c3d4-0000-4000-8000-000000000000
```

Ini memungkinkan satu layar Trash mengelola banyak tipe entitas tanpa tabrakan id.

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

## Panduan Menggunakan Trash

1. **Buka Trash** dari sidebar (`/trash`). Layar memuat semua item yang soft-deleted.
2. **Pulihkan** item untuk mengembalikannya ke fitur aslinya (menjadi aktif kembali).
3. **Hapus permanen** untuk menghapus item secara permanen. Dialog konfirmasi ditampilkan sebelum tindakan destruktif ini.
4. **Kosongkan Trash** menghapus permanen setiap item yang ada di daftar.

> **Catatan:** Hapus permanen bersifat destruktif dan tidak bisa dibatalkan. Pulihkan selalu menjadi opsi yang aman.

## Terkait

- [Referensi API Trash](/id/reference/features/trash)
- [Procurement](/id/guide/features/procurement)
- [Banner](/id/guide/features/banner)

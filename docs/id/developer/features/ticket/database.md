# Skema Database Tiket

Modul tiket menggunakan dua tabel utama: `tickets` untuk metadata tiket dan `assets` untuk file attachment yang terhubung.

## 1. Tabel `tickets`
Menyimpan detail tiket, tingkat prioritas, dan UUID file attachment.

| Kolom | Tipe Data | Batasan | Keterangan |
|--------|------|-------------|-------------|
| `id` | `UUID` | `PRIMARY KEY` | Identifier unik tiket |
| `title` | `VARCHAR(255)` | `NOT NULL` | Judul tiket |
| `description` | `TEXT` | | Deskripsi lengkap mengenai kendala |
| `status` | `VARCHAR(50)` | `NOT NULL` | Enum TicketStatus (OPEN, IN_PROGRESS, RESOLVED, CLOSED) |
| `priority` | `VARCHAR(50)` | `NOT NULL` | Enum TicketPriority (LOW, MEDIUM, HIGH, CRITICAL) |
| `company_id` | `UUID` | | UUID organisasi/perusahaan yang terhubung |
| `attachment_asset_ids` | `UUID[]` | `NOT NULL` | Array UUID referencing file assets |
| `created_by` | `VARCHAR(255)` | `NOT NULL` | Pembuat tiket |
| `created_at` | `TIMESTAMPTZ` | | Tanggal dibuat |
| `updated_at` | `TIMESTAMPTZ` | | Tanggal diperbarui |

## 2. Tabel `assets`
Menyimpan file yang diunggah ke ImageKit CDN.

| Kolom | Tipe Data | Batasan | Keterangan |
|--------|------|-------------|-------------|
| `id` | `UUID` | `PRIMARY KEY` | Identifier unik aset |
| `name` | `VARCHAR(255)` | `NOT NULL` | Nama file asli |
| `file_path` | `VARCHAR(500)` | `NOT NULL` | Lokasi file di CDN |
| `file_size` | `INTEGER` | `NOT NULL` | Ukuran file dalam bytes |
| `mime_type` | `VARCHAR(100)` | `NOT NULL` | Format media (contoh: image/png, application/pdf) |
| `created_at` | `TIMESTAMPTZ` | | Tanggal diunggah |

# Banner Management — REST API

> **Catatan penting:** Manajemen banner di aplikasi desktop Civly **TIDAK ada di Frontend desktop**. Pembuatan/kelola banner dilakukan melalui **admin panel eksternal** yang memanggil **REST API** backend di bawah ini. Frontend desktop hanya *menampilkan* banner aktif (via GraphQL `activeBanners` / `bannersStream`).

## Autentikasi

Semua endpoint REST banner memerlukan header:

```
X-Api-Key: <CLIENT_MANAGEMENT_API_KEY>
```

Nilai `CLIENT_MANAGEMENT_API_KEY` diambil dari environment (default dev: `secret_client_key`).

- Tanpa / salah `X-Api-Key` → `401 Unauthorized`.

## Base URL

```
http://<host>:8080/api/banners
```

## Endpoint

### 1. List Banner

```
GET /api/banners?is_active=<true|false>
```

Query param `is_active` opsional. Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "7f3ba2fd-9bb2-4eaa-b8f7-79fbb643d7f5",
      "title": "Pemeliharaan Terjadwal",
      "content": "Server down 2 jam.",
      "is_active": true,
      "meta": {},
      "start_at": null,
      "end_at": null,
      "created_at": "2026-08-03T05:37:38Z",
      "updated_at": "2026-08-03T05:37:38Z",
      "deleted_at": null
    }
  ],
  "error": null
}
```

### 2. Detail Banner

```
GET /api/banners/<id>
```

### 3. Create Banner

```
POST /api/banners
Content-Type: application/json
```

Body:

```json
{
  "title": "Judul Banner",
  "content": "Isi pengumuman",
  "is_active": true,
  "meta": { "showOnce": true },
  "start_at": "2026-08-03T00:00:00Z",
  "end_at": "2026-08-10T00:00:00Z"
}
```

- `title`, `content`: wajib.
- `is_active`, `meta`, `start_at`, `end_at`: opsional.
- `meta` (JSON) untuk konfigurasi dinamis seperti `showOnce` (tampil sekali per perangkat).

### 4. Update Banner

```
PUT /api/banners/<id>
Content-Type: application/json
```

Semua field opsional (hanya yang dikirim yang diubah):

```json
{
  "title": "Judul Baru",
  "is_active": false
}
```

### 5. Delete Banner (soft delete)

```
DELETE /api/banners/<id>
```

### 6. Toggle Active

```
PATCH /api/banners/<id>/toggle
Content-Type: application/json
```

Body:

```json
{ "is_active": true }
```

## Catatan

- Delete bersifat **soft delete** (record ditandai `deleted_at`), bukan hapus permanen.
- Konten `title`/`content` di-`sanitize` (anti XSS) di sisi server.
- Frontend desktop tetap membaca banner aktif via GraphQL `activeBanners` (device-specific, mengikuti jadwal + `showOnce`).

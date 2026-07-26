# Ringkasan Civly GraphQL API

Selamat datang di dokumentasi Civly GraphQL API. Backend Civly telah dimigrasikan ke GraphQL untuk menyediakan antarmuka yang terpadu dan type-safe untuk mengelola todo, perusahaan, proyek pengadaan, tiket, dokumen, serta log/metrik sistem.

## Endpoint GraphQL

* **URL:** `http://localhost:8080/graphql`
* **Playground:** `http://localhost:8080/graphql` (GET)
* **Metode HTTP:** `POST` untuk query dan mutasi.

### Format Permintaan HTTP POST

```json
{
  "query": "query { todos { id title completed } }",
  "variables": {}
}
```

## Menjalankan dengan Docker

```bash
docker compose up --build -d
```
* **URL Aplikasi:** `http://localhost:8080`
* **URL Dokumentasi:** `http://localhost:8001`

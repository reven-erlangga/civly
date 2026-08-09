# Indikator Aktivitas & Riwayat Sinkron

## Indikator Sinkronisasi

Di bilah status bawah aplikasi terdapat indikator status koneksi:

- **Online** — terhubung ke jaringan.
- **Offline** — tidak ada koneksi; data tetap disimpan lokal dan antrian sinkronisasi menunggu.
- **Terakhir Sinkron** — waktu sinkronisasi terakhir yang berhasil.

## Riwayat Sinkron

Panel **Activity Sync** (di bilah navigasi) menampilkan riwayat antrian sinkronisasi: entitas, aksi, status (pending/sukses/gagal), dan payload.

## Cara Kerja Offline-First

```mermaid
flowchart LR
    A[Aksi Pengguna] --> B[Simpan ke SQLite lokal]
    B --> C{Online?}
    C -->|Ya| D[Sinkron ke backend via GraphQL]
    C -->|Tidak| E[Antri di Sync Queue]
    E --> F{Kembali online?}
    F -->|Ya| D
```

Setiap mutasi memakai **Idempotency-Key** sehingga retry tidak menggandakan data. Saat aplikasi kembali online, antrian diproses otomatis.

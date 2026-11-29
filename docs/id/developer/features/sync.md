# Sinkronisasi Offline-First & Indikator Aktivitas — Internal

Mutasi pengguna ditulis lebih dulu ke SQLite lokal, lalu dikirim ke backend lewat antrian sinkronisasi yang tahan putus koneksi. Indikator aktivitas menampilkan status koneksi, waktu sinkronisasi terakhir yang berhasil, dan riwayat antrian.

> Audiens: developer. Untuk panduan pengguna lihat [Indikator Aktivitas & Riwayat Sinkron](/id/guide/features/activity_indicator).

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

## File Utama

| File | Peran |
|------|-------|
| `desktop/src/shared/utils/sync/queue.util.ts` | Mesin sinkronisasi: simpan lokal lalu sinkron, enqueue, drain |
| `desktop/src/shared/utils/sync/registry.util.ts` | Registry `entity:action` → mutation GraphQL |
| `desktop/src/shared/utils/sync/fingerprint.util.ts` | Header device fingerprint + header auth |
| `desktop/src/shared/utils/sync/storage.util.ts` | Helper persistensi lokal untuk item antrian |
| `desktop/src/shared/utils/sync/gate.util.ts` | Gate tier di sisi klien (hanya sinkronisasi online yang di-gate) |
| `desktop/src/features/core/activity-indicator/parts/ActivityIndicator.svelte` | Indikator bilah status |
| `desktop/src/features/core/activity-indicator/parts/SyncHistoryModal.svelte` | Modal riwayat antrian |
| `desktop/src/features/core/activity-indicator/stores/activity-indicator.stores.svelte.ts` | State indikator + riwayat |

## Fungsi Inti

| Fungsi | Perilaku |
|--------|----------|
| `syncMutation()` | Simpan lokal, sinkron ke backend langsung, tangani `TOKEN_EXPIRED` dengan refresh sesi |
| `enqueueAndSync()` | Antrikan mutasi saat offline, kirim saat koneksi kembali |
| `processSyncQueue()` | Drain antrian lokal, melampirkan idempotency key per item |
| `registerSyncMutation()` / `lookupSyncMutation()` | Memetakan `entity:action` ke mutation yang harus di-replay |
| `getDeviceHeaders()` | Menyusun header device fingerprint plus `Authorization` |
| `startSyncListener()` | Memproses antrian pada event `online` browser |

## Idempotency

- Setiap item antrian membawa header `Idempotency-Key` saat di-replay.
- Backend mengekstraknya di `app/src/idempotency.rs`, sehingga mutasi yang di-retry dan sebenarnya sudah sukses mengembalikan hasil awal alih-alih menyisipkan baris duplikat.
- Replay jadi aman setelah crash, periode offline, dan refresh token.

## Bagian Sisi Server

- `app/src/graphql.rs` — handler `/graphql` plus transport WebSocket yang dipakai klien.
- `app/src/features/activity/` — query log aktivitas yang menjadi sumber tampilan riwayat.
- `app/src/idempotency.rs` — extractor header `IdempotencyKey`.

## Terkait

- [Ikhtisar arsitektur](/id/developer/)

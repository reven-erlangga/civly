# Auto-Updater & Manajemen Rilis — Internal

Aplikasi desktop memeriksa, mengunduh, dan memasang rilis baru secara otomatis. Rilis disimpan di tabel `releases` pada backend dan dilayani ke klien Tauri lewat endpoint update khusus; sisi klien memakai `tauri-plugin-updater`.

> Audiens: developer. Untuk panduan pengguna lihat [Auto-Updater](/id/guide/features/auto_updater) dan [Updater Desktop](/id/guide/features/desktop_updater).

## Cara Kerja

```mermaid
flowchart LR
    subgraph Admin
        A[createRelease via GraphQL] --> B[(tabel releases)]
    end
    subgraph Desktop
        C[UpdateChecker] --> D[tauri-plugin-updater]
        D --> E[GET /api/update/target/version]
    end
    B --> E
    E -->|200 + JSON| D
    E -->|204| D
```

1. Admin mempublikasikan rilis (versi, target platform, URL unduhan, signature minisign) via mutation GraphQL `createRelease`.
2. Aplikasi desktop memanggil `check()` dari `@tauri-apps/plugin-updater` — dari menu aplikasi (**File → Check for Updates…** / **Help → Check for Updates…** di macOS), dari **Preferensi → Pembaruan** (kartu berisi versi klien dan tombol pengecekan), atau otomatis saat aplikasi diluncurkan.
3. Updater memanggil endpoint backend `GET /api/update/{target}/{current_version}`.
4. Jika ada rilis aktif yang lebih baru, backend mengembalikan `200` berisi manifest JSON; jika tidak, `204 No Content`.
5. Saat update tersedia, aplikasi menampilkan banner/badge dan modal (nomor versi + **Download & Install**); progres ditampilkan saat mengunduh, lalu aplikasi dimulai ulang dengan versi baru.

## Backend (Rust)

### Database

Tabel `releases`:

| Kolom | Tipe | Catatan |
|--------|------|--------|
| `id` | UUID | PK |
| `version` | text | misal `1.0.1` |
| `notes` | text | changelog |
| `platform` | text | target triple, misal `darwin-aarch64`, `windows-x86_64` |
| `url` | text | URL unduhan installer (asset GitHub Release, dsb.) |
| `signature` | text | isi file minisign `.sig` |
| `is_active` | boolean | hanya rilis aktif yang dilayani |
| `created_at` / `updated_at` | timestamptz | |

### Modul

| File | Peran |
|------|------|
| `src/features/updater/types.rs` | `Release`, `CreateReleaseInput`, `UpdatePayload` |
| `src/features/updater/service.rs` | CRUD, `compare_versions`, `latest_for_platform`, `build_update_payload` |
| `src/features/updater/rest.rs` | `GET /api/update/<target>/<current_version>` |
| `src/features/updater/mod.rs` | Resolver GraphQL |
| `src/features/updater/tests.rs` | Test perbandingan versi + CRUD + pemilihan rilis terbaru |

### GraphQL

- `releases` (query) — daftar semua rilis, terbaru dulu (`ORDER BY created_at DESC`)
- `createRelease(input)` (mutation, `TokenGuard`) — publikasikan rilis
- `deleteRelease(id)` (mutation, `TokenGuard`) — hapus rilis

### Endpoint Update

`GET /api/update/{target}/{current_version}`

- `target` = target triple Tauri (`darwin-aarch64`, `windows-x86_64`, ...)
- Mengembalikan `200` berisi JSON saat ada rilis aktif lebih baru:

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

- Mengembalikan `204 No Content` saat klien sudah versi terbaru.

> **Perbandingan versi**: bagian bertitik dibandingkan secara numerik (`1.10.0` > `1.9.0`). Hanya rilis yang lebih baru dari versi saat ini yang dilayani.

Endpoint ini tidak memakai auth guard — protokol updater mengandalkan signature minisign, bukan identitas pemanggil.

## Desktop (Tauri 2 + Svelte 5)

### Setup

`tauri-plugin-updater` diregistrasi di `src-tauri/src/lib.rs` dan diaktifkan di `capabilities/default.json` (`updater:default`). Endpoint dan public key ada di `tauri.conf.json`:

```json
"updater": {
  "pubkey": "YOUR_MINISIGN_PUBKEY",
  "endpoints": [
    "https://your-backend-host/api/update/{{target}}/{{current_version}}"
  ]
}
```

`@tauri-apps/plugin-updater` dipasang sebagai dependensi npm.

Untuk pengembangan endpoint mengarah ke `http://127.0.0.1:8080/api/update/...`; ganti dengan host backend sebenarnya untuk produksi.

### Slice fitur

| File | Peran |
|------|-------|
| `desktop/src/features/core/updater/stores/updater.stores.ts` | Store: `checkForUpdates`, `downloadAndInstall`, state machine status |
| `desktop/src/features/core/updater/stores/updater.stores.test.ts` | Test transisi store dengan updater mock |
| `desktop/src/features/core/updater/Index.svelte` (UpdateChecker) | Badge Navbar + modal untuk status available / downloading / installing |

Komponen `UpdateChecker` memeriksa update otomatis saat aplikasi diluncurkan, menampilkan badge "Pembaruan tersedia" jika ada versi baru, dan membuka modal untuk mengunduh & memasang. Progres ditampilkan saat mengunduh, dan aplikasi dimulai ulang setelah terpasang.

## Menerbitkan Rilis

1. **Bangun aplikasi bertanda tangan** (signing diperlukan agar Gatekeeper macOS menerima update):

   ```bash
   # macOS (arsip .app.tar.gz + .sig)
   TAURI_SIGNING_PRIVATE_KEY=... TAURI_SIGNING_PRIVATE_KEY_PASSWORD=... pnpm tauri build --bundles app
   ```

2. **Buat release di backend** via GraphQL `createRelease` (versi, catatan, tanggal, dan per-platform URL + tanda tangan minisign).
3. Versi harus **lebih tinggi** dari versi klien (perbandingan numerik per bagian).

Karena `url` bebas, Anda dapat mengarahkannya ke **asset GitHub Release**:

1. Buat tag release dan unggah installer hasil bundle (misal `.dmg`, `.app.tar.gz`, `.msi`, `.exe`) beserta file `.sig`-nya.
2. Di backend, panggil `createRelease` dengan:
   - `url` = `https://github.com/<user>/<repo>/releases/download/v1.1.0/<asset>`
   - `signature` = isi file `.sig` yang sesuai
   - `platform` = target triple (misal `darwin-aarch64`)
3. Aplikasi desktop akan mendeteksi dan menawarkan update.

> [!IMPORTANT]
> - Kunci privat minisign (`src-tauri/updater-keys/civly-updater.key`, password: `<your-key-password>`) digunakan untuk menandatangani paket — jangan pernah commit kunci privat.
> - Endpoint update di `tauri.conf.json` mengarah ke `http://127.0.0.1:8080/api/update/...` untuk pengembangan; untuk produksi ganti dengan host backend sebenarnya.

## Mengonfigurasi `tauri.conf.json` dari environment variable

`tauri.conf.json` adalah JSON statis dan **tidak punya substitusi `${ENV}` bawaan**. Untuk menyuntikkan nilai (misal `pubkey` atau `endpoints` updater) saat build, pilih salah satu:

1. **Flag CLI `--config`** — build dengan file JSON hasil generate env:
   ```bash
   tauri build --config <(echo "{\"plugins\":{\"updater\":{\"pubkey\":\"$UPDATER_PUBKEY\"}}}")
   ```
   File config digabung berurutan, jadi ini hanya menimpa key yang Anda set.

2. **`beforeBuildCommand`** — script Node/shell kecil menulis fragment config sementara sebelum Tauri build:
   ```json
   "beforeBuildCommand": "node scripts/inject-updater-config.mjs"
   ```
   Script membaca `process.env.UPDATER_PUBKEY` / `UPDATER_ENDPOINT` dan menghasilkan fragment `--config` tambahan (atau mem-patch file).

3. **Baca env saat runtime di Rust** — alih-alih lewat config, set endpoint/pubkey updater di `lib.rs` dari env var saat startup. Cocok bila nilainya harus dinamis per instalasi, bukan di-bake saat build.

> **Rekomendasi untuk alur GitHub Release:** opsi 1 atau 2, dengan host/pubkey asli tidak masuk source control (pakai `.env` + secret CI).

## Testing

- Backend: `cargo test --bin civly_backend features::updater` (perbandingan versi + CRUD + pemilihan terbaru).
- Desktop: `npx vitest run src/features/core/updater` (transisi store dengan updater mock).

## Terkait

- [Ikhtisar arsitektur](/id/developer/)
- [Referensi Auto-Updater](/id/reference/features/auto_updater)

# Auto-Updater & Manajemen Rilis

Fitur Auto-Updater memungkinkan aplikasi desktop Civly memeriksa, mengunduh, dan memasang rilis baru secara otomatis. Rilis disimpan di backend dan dilayani ke klien Tauri lewat endpoint update khusus. Panduan ini berfokus pada implementasi **Rust/Tauri** (project tidak lagi memakai backend Laravel).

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
2. Aplikasi desktop memanggil `check()` dari `@tauri-apps/plugin-updater`.
3. Updater memanggil endpoint backend `GET /api/update/{target}/{current_version}`.
4. Jika ada rilis aktif yang lebih baru, backend mengembalikan `200` berisi manifest JSON; jika tidak, `204 No Content`.
5. Saat update tersedia, aplikasi menampilkan banner dan modal; pengguna dapat mengunduh & memasang, lalu aplikasi dimulai ulang.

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

### GraphQL

- `releases` (query) — daftar semua rilis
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

### Slice fitur

| File | Peran |
|------|------|
| `stores/updater.stores.ts` | Store: `checkForUpdates`, `downloadAndInstall`, state machine status |
| `components/UpdateChecker.svelte` | Badge Navbar + modal untuk status available / downloading / installing |

Komponen `UpdateChecker` memeriksa update otomatis saat aplikasi diluncurkan, menampilkan badge "Pembaruan tersedia" jika ada versi baru, dan membuka modal untuk mengunduh & memasang. Progres ditampilkan saat mengunduh, dan aplikasi dimulai ulang setelah terpasang.

## Alur GitHub Release

Karena `url` bebas, Anda dapat mengarahkannya ke **asset GitHub Release**:

1. Buat tag release dan unggah installer hasil bundle (misal `.dmg`, `.app.tar.gz`, `.msi`, `.exe`) beserta file `.sig`-nya.
2. Di backend, panggil `createRelease` dengan:
   - `url` = `https://github.com/<user>/<repo>/releases/download/v1.1.0/<asset>`
   - `signature` = isi file `.sig` yang sesuai
   - `platform` = target triple (misal `darwin-aarch64`)
3. Aplikasi desktop akan mendeteksi dan menawarkan update.

## Testing

- Backend: `cargo test --bin civly_backend features::updater` (perbandingan versi + CRUD + pemilihan terbaru).
- Desktop: `npx vitest run src/features/core/updater` (transisi store dengan updater mock).

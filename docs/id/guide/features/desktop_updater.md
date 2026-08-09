# Updater Desktop (Klien)

Aplikasi desktop mendukung **update otomatis** (via `tauri-plugin-updater`) dengan manifest versi yang disediakan backend Civly.

## Mengecek Update

- **Menu aplikasi** (macOS): **File → Check for Updates…** atau **Help → Check for Updates…**.
- **Preferensi → Pembaruan**: kartu menampilkan versi klien dan tombol pengecekan.

## Alur

1. Klik **Check for Updates** — aplikasi menanyakan endpoint `GET /api/update/{target}/{current_version}` pada server backend.
2. Jika ada versi baru, dialog menampilkan nomor versi dan tombol **Download & Install**.
3. Setelah unduhan selesai, aplikasi **menutup dan membuka ulang** dengan versi baru.

## Menyiapkan Rilis Baru (untuk pengelola)

1. **Bangun aplikasi bertanda tangan** (signing diperlukan agar Gatekeeper macOS menerima update):
   ```bash
   # macOS (arsip .app.tar.gz yang ditandatangani + .sig)
   TAURI_SIGNING_PRIVATE_KEY=... TAURI_SIGNING_PRIVATE_KEY_PASSWORD=... pnpm tauri build --bundles app
   ```
2. **Buat release di backend** via GraphQL `createRelease` (versi, catatan, tanggal, dan per-platform URL + tanda tangan minisign).
3. Versi harus **lebih tinggi** dari versi klien (perbandingan numerik per bagian).

> [!IMPORTANT]
> - Kunci privat minisign (`src-tauri/updater-keys/civly-updater.key`, password: `civly-dev-key`) digunakan untuk menandatangani paket — jangan pernah commit kunci privat.
> - Endpoint update di `tauri.conf.json` mengarah ke `http://127.0.0.1:8080/api/update/...` untuk pengembangan; untuk produksi ganti dengan host backend sebenarnya.

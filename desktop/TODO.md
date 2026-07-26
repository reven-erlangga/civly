# Tauri v2 Auto-Updater Integration with Laravel Backend

Panduan ini menjelaskan arsitektur dan langkah-langkah teknis untuk membuat fitur update patch otomatis pada aplikasi Civly (Tauri v2) menggunakan backend Laravel.

---

## 1. Alur Kerja (Workflow) Updater

Tauri v2 memiliki plugin updater bawaan (`@tauri-apps/plugin-updater`). Alur kerjanya adalah sebagai berikut:
1. Aplikasi Civly mengirimkan request ke API Laravel dengan membawa parameter versi saat ini, arsitektur, dan sistem operasi.
2. Laravel memeriksa apakah ada versi yang lebih tinggi di database/konfigurasi.
   - Jika **ada update**: Laravel mengembalikan status `200 OK` berisi informasi versi baru, deskripsi update, signature keamanan, dan tautan unduh `.exe` baru.
   - Jika **tidak ada update** (versi sudah paling baru): Laravel mengembalikan status `204 No Content`.
3. Tauri memverifikasi signature file unduhan (keamanan) dan otomatis memasang (patch) pembaruan di Windows.

---

## 2. Implementasi di Backend (Laravel)

### A. Membuat Database Migration untuk Rilis
Buat tabel `releases` untuk menyimpan berkas rilis dan signature keamanannya.

```bash
php artisan make:migration create_releases_table
```

Edit file migrasi tersebut:
```php
Schema::create('releases', function (Blueprint $table) {
    $table->id();
    $table->string('version'); // Contoh: 1.0.1
    $table->text('notes')->nullable(); // Catatan rilis / changelog
    $table->string('platform'); // Contoh: windows-x86_64, darwin-aarch64
    $table->string('url'); // URL download file installer .exe atau .msi
    $table->text('signature'); // Isi file .sig (Minisign Signature)
    $table->timestamps();
});
```

### B. Membuat Controller Pemeriksaan Update
Buat `UpdateController` untuk menangani kecocokan versi client.

```bash
php artisan make:controller UpdateController
```

Tambahkan logika pencarian versi baru (membandingkan menggunakan `version_compare`):

```php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Release;

class UpdateController extends Controller
{
    public function checkUpdate($platform, $arch, $current_version)
    {
        $targetPlatform = "{$platform}-{$arch}"; // Contoh: windows-x86_64

        // Cari rilis terbaru untuk platform ini
        $latestRelease = Release::where('platform', $targetPlatform)
            ->orderBy('id', 'desc')
            ->first();

        // Bandingkan dengan versi client saat ini
        if ($latestRelease && version_compare($latestRelease->version, $current_version, '>')) {
            return response()->json([
                'version' => $latestRelease->version,
                'notes' => $latestRelease->notes ?? "Pembaruan sistem baru tersedia.",
                'pub_date' => $latestRelease->created_at->toRfc3339String(),
                'platforms' => [
                    $targetPlatform => [
                        'signature' => $latestRelease->signature,
                        'url' => $latestRelease->url,
                    ]
                ]
            ], 200);
        }

        // Jika tidak ada update, kembalikan status 204
        return response()->noContent();
    }
}
```

### C. Mendaftarkan Route API di Laravel
Tambahkan route dinamis di `routes/api.php`:

```php
Route::get('/update/{platform}/{arch}/{current_version}', [UpdateController::class, 'checkUpdate']);
```

---

## 3. Konfigurasi di Aplikasi Desktop (Tauri)

### A. Install Plugin Updater di Cargo.toml
Tambahkan dependensi updater ke `src-tauri/Cargo.toml`:

```toml
[dependencies]
tauri-plugin-updater = "2"
```

Inisialisasi plugin di `src-tauri/src/lib.rs`:

```rust
builder
    .plugin(tauri_plugin_updater::Builder::new().build()) // Tambahkan ini
    .plugin(tauri_plugin_deep_link::init())
```

### B. Konfigurasi Endpoint di tauri.conf.json
Edit file `src-tauri/tauri.conf.json` untuk mengaktifkan updater dan mengarahkan endpoint ke API Laravel:

```json
{
  "plugins": {
    "updater": {
      "active": true,
      "endpoints": [
        "https://api.civly.id/api/update/{{target}}/{{arch}}/{{current_version}}"
      ],
      "pubkey": "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6ID..." 
    }
  }
}
```
> **PENTING**: Lapangan `pubkey` diisi dengan *Public Key* Minisign Anda. Tauri mewajibkan penandatanganan kode (code signing) untuk keamanan update agar file tidak dimanipulasi peretas.

### C. Cara Menghasilkan Kunci Keamanan (Minisign)
Gunakan CLI Tauri untuk membuat sepasang kunci (Private & Public key):
```bash
npx tauri signer generate -w ~/.tauri/civly.key
```
- **Public Key** dimasukkan ke `pubkey` di `tauri.conf.json`.
- **Private Key** (dan passwordnya) digunakan saat membangun (build) aplikasi untuk menghasilkan file signature `.sig` berkas installer.
- Masukkan isi file `.sig` hasil build tersebut ke kolom `signature` di database Laravel.

---

## 4. Implementasi di Frontend Svelte

Di halaman Svelte (contohnya saat mengklik tombol **Cek Pembaruan** di Settings), Anda bisa memanggil plugin updater secara langsung:

```html
<script lang="ts">
    import { check } from '@tauri-apps/plugin-updater';
    import { relaunch } from '@tauri-apps/plugin-process';

    let isChecking = false;
    let statusMessage = "";

    async function handleCheckUpdate() {
        isChecking = true;
        statusMessage = "Memeriksa pembaruan...";
        
        try {
            const update = await check();
            if (update) {
                statusMessage = `Versi baru ${update.version} tersedia. Mengunduh rilis...`;
                
                // Mulai unduh dan pasang update
                await update.downloadAndInstall();
                
                statusMessage = "Pembaruan berhasil dipasang. Memuat ulang aplikasi...";
                // Restart aplikasi agar versi baru aktif
                await relaunch();
            } else {
                statusMessage = "Aplikasi Anda sudah menggunakan versi terbaru.";
            }
        } catch (error) {
            statusMessage = "Gagal memproses update: " + error;
        } finally {
            isChecking = false;
        }
    }
</script>

<button on:click={handleCheckUpdate} disabled={isChecking}>
    {isChecking ? "Checking..." : "Cek Pembaruan"}
</button>

<p>{statusMessage}</p>
```

---

## 5. Ringkasan Deployment & Perilisan Update
Saat Anda merilis versi baru (misalnya `v0.2.0`):
1. Jalankan `pnpm tauri build` dengan environment variable private key signer aktif.
2. Tauri akan menghasilkan berkas rilis (misalnya `civly-setup.exe` dan pendampingnya `civly-setup.exe.sig`).
3. Upload `civly-setup.exe` ke server penyimpanan Anda (seperti AWS S3, Google Cloud Storage, atau public asset Laravel).
4. Ambil isi teks signature dari file `civly-setup.exe.sig`.
5. Masukkan record baru ke database Laravel tabel `releases` dengan kolom:
   - `version` = `"0.2.0"`
   - `platform` = `"windows-x86_64"`
   - `url` = `"https://domain-kamu.com/storage/civly-setup.exe"`
   - `signature` = `"[isi teks dari .sig]"`
6. Aplikasi Civly di komputer pengguna akan mendeteksi update secara otomatis saat dibuka atau saat tombol cek ditekan!

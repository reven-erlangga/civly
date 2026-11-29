# Checklist Media untuk Docs

Dokumen kerja internal — tidak ditautkan di sidebar.

## Aturan teknis

- **Screenshot**: PNG, lebar 1440 px (atau 2x retina 2880 px), maksimal ±400 KB, UI gelap/terang konsisten.
- **Crop**: hanya area yang relevan (panel/tombol), jangan seluruh desktop.
- **Anotasi**: kotak/panah + angka 1, 2, 3 untuk urutan klik.
- **Data**: jangan tampilkan data asli — blur/ganti nama, email, nomor telepon, nominal kontrak.
- **Penamaan**: `<lang>/<fitur>-<nomor>-<slug>.png`, contoh `id/backup-02-riwayat.png`, `en/backup-02-history.png`.
- **Lokasi file**: `docs/public/images/guide/<lang>/...`
- **Embed**: `![Riwayat backup](/images/guide/id/backup-02-riwayat.png)`
- **Video** (opsional): MP4/WebM, 15–30 detik, maksimal 5 MB, tanpa audio.
  Lokasi: `docs/public/media/<lang>/...` — embed dengan `<video controls>`.
- **Bilingual**: untuk halaman EN, ambil screenshot dengan bahasa aplikasi **English** (Preferensi → Bahasa). Kalau tidak memungkinkan, pakai screenshot ID + tulis "(Indonesian UI)" di caption.

## Daftar screenshot per halaman

| # | Halaman docs | Yang direkam | Kenapa perlu |
|---|---|---|---|
| 1 | `getting-started` | Layar wizard bahasa (langkah 1) | Titik masuk pertama pengguna |
| 2 | `getting-started` | Dashboard setelah wizard selesai | Bukti onboarding berhasil |
| 3 | `getting-started` | Form **Tambah Perusahaan** terisi | Contoh minimal data |
| 4 | `getting-started` | Wizard pengadaan langkah 1 + dropdown Perusahaan | Menjelaskan konsep pemegang pengadaan |
| 5 | `getting-started` | Tombol **Backup Sekarang** + file `.7z` di Downloads | Membuktikan backup lokal |
| 6 | `dashboard` | Kartu statistik + daftar mitra | Orientasi halaman |
| 7 | `company` | Daftar perusahaan | Bentuk data |
| 8 | `company` | Form langkah 1–3 (nama, kontak, alamat) | Urutan input |
| 9 | `company` | Detail perusahaan + kontak tersensor (`****1234`) | Menjelaskan masking |
| 10 | `procurement` | Daftar + filter status | Navigasi |
| 11 | `procurement` | Wizard langkah 1 (nama + **Perusahaan**) | Bagian paling sering salah |
| 12 | `procurement` | Wizard langkah 2 (anggaran, tenggat) | Input wajib |
| 13 | `procurement` | Wizard langkah 3 (pejabat) | Input wajib |
| 14 | `procurement` | Detail pengadaan (ringkasan + progress) | Hasil akhir |
| 15 | `procurement` | Milestone/task selesai | Fitur turunan |
| 16 | `documents` | Explorer folder + "Lainnya" | Struktur folder |
| 17 | `documents` | Preview PDF penuh | Bukti viewer |
| 18 | `documents` | Panel komentar + highlight | Fitur kolaborasi |
| 19 | `documents` | Modal PIN file terkunci | Fitur keamanan |
| 20 | `documents` | Toast setelah klik share | Umpan balik aksi |
| 21 | `event` | Tampilan bulan | Orientasi |
| 22 | `event` | Modal buat event (tanggal + waktu) | Alur input |
| 23 | `event` | Event dari pengadaan muncul di kalender | Menjelaskan sinkron internal |
| 24 | `sticky_note` | Kanvas dengan 2–3 catatan warna berbeda | Fitur visual |
| 25 | `backup` | Kartu **Backup Lokal (.7z)** (mode desktop) | Perbedaan lokal vs server |
| 26 | `backup` | Riwayat backup (2–3 file) | Hasil backup |
| 27 | `backup` | Modal konfirmasi restore + checkbox | Peringatan destruktif |
| 28 | `backup` | Modal selesai + tombol restart | Langkah akhir |
| 29 | `backup` | Snapshot server (jika server tersedia) | Mode server |
| 30 | `trash` | Daftar item terhapus | Orientasi |
| 31 | `trash` | Konfirmasi hapus permanen | Peringatan |
| 32 | `search` | Overlay pencarian + hasil | Fitur global |
| 33 | `notifications` | Panel notifikasi | Orientasi |
| 34 | `preferences` | Tab tampilan (tema, ukuran teks, bahasa) | Personalisasi |
| 35 | `preferences` | Bagian server URL | Kapan butuh server |
| 36 | `logs_metrics` | Daftar log aktivitas | Orientasi |
| 37 | `logs_metrics` | Statistik sistem dengan nilai `-` | Menjelaskan data tidak terbaca |
| 38 | `setup_wizard` | Tiga langkah wizard | First run |
| 39 | `server_config` | Form URL + hasil tes koneksi | Setup server |
| 40 | `file_lock` | Set PIN + file terkunci | Keamanan berkas |
| 41 | `upload` | Drag & drop + progress | Alur unggah |

## Video (opsional, prioritas)

| # | Halaman | Durasi | Isi |
|---|---|---|---|
| V1 | `getting-started` | 30–45 s | Buat perusahaan → pengadaan → unggah dokumen |
| V2 | `backup` | 20–30 s | Backup → restore → aplikasi restart |
| V3 | `activity_indicator` | 15–20 s | Indikator Offline → Online, data tersinkron |
| V4 | `file_lock` | 15 s | Pasang PIN → kunci → buka dengan PIN |

Video hanya untuk alur yang sulit dijelaskan dengan screenshot; sisanya cukup gambar.

## Setelah rekaman

1. Kompres PNG (mis. `oxipng`/`pngquant`) sebelum commit.
2. Tambahkan caption bernomor di halaman: `*Gambar 3. Langkah pertama wizard.*`
3. Update halaman terkait dengan embed di posisi langkah yang sesuai.
4. Jalankan `cd docs && pnpm docs:build` untuk memastikan path gambar valid.

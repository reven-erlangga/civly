# Cadangan & Pulihkan

Menyimpan salinan seluruh data Civly ke satu berkas, dan memulihkannya saat diperlukan.

## Yang perlu disiapkan
- Ruang penyimpanan yang cukup. Berkas cadangan disimpan di folder **Downloads**.

## Langkah
1. Buka **Cadangan & Pulihkan** pada grup **Administrasi**.
2. Pada kartu **Backup Lokal (.7z)**, klik **Backup Sekarang**. Centang **Sertakan snapshot server** bila ingin ikut menyimpan salinan data server.
3. Untuk memulihkan, klik **Restore dari File**, pilih berkas `.7z`, centang pernyataan konfirmasi, lalu **Pulihkan Sekarang**.
4. Aplikasi dimulai ulang setelah pemulihan selesai.

## Hasilnya
Satu berkas `.7z` berisi basis data, dokumen, dan lampiran; riwayat cadangan tampil di kartu yang sama. Sebelum pemulihan berjalan, Civly membuat cadangan pengaman data yang sekarang.

## Perhatian
- Pemulihan mengganti seluruh data lokal saat ini.
- Cadangan lokal hanya tersedia di aplikasi desktop, tidak di browser.
- **Snapshot Server** hanya bisa dibuat dan dipulihkan bila server terhubung.

## Kalau bermasalah
- Tombol **Backup Sekarang** tidak aktif → pastikan aplikasi desktop Civly, bukan versi browser.
- Cadangan tidak terlihat di riwayat → klik **Segarkan**; daftar dibaca dari folder **Downloads**.
- Pemulihan gagal → berkas mungkin tidak lengkap; gunakan berkas cadangan lain dan pastikan aplikasi tidak sedang menulis data.

> Detail teknis: [Cadangan & Pulihkan](/id/developer/features/backup)

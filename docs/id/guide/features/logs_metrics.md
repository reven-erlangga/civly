# Log Aktivitas & Statistik Sistem

Melihat jejak perubahan data dan kondisi teknis aplikasi.

## Yang perlu disiapkan
- Untuk **Log Aktivitas**: server yang terhubung. **Statistik Sistem** tetap bisa dibuka tanpa server.

## Langkah
1. Buka **Log Aktivitas** pada grup **Analitik**, lalu ketik kata kunci atau pilih filter **All**, **Success**, **Info**, **Warning**, atau **Error**.
2. Buka **Statistik Sistem** untuk melihat versi klien, sinkronisasi terakhir, dan spesifikasi komputer.
3. Klik **Uji Latensi** untuk mengukur waktu respons server.

## Hasilnya
Log menampilkan aktivitas pengadaan beserta waktunya. Statistik menampilkan latensi rata-rata, status keamanan koneksi (**Koneksi Terenkripsi** atau **Tidak Terenkripsi**), dan kondisi jaringan.

## Perhatian
- Tanpa server, Log Aktivitas kosong dan pengujian latensi gagal.
- Grafik latensi mulai kosong dan terisi setelah **Uji Latensi** dijalankan.
- Filter bawaan masih berbahasa Inggris (**All**, **Success**, **Info**, **Warning**, **Error**).

## Kalau bermasalah
- Log kosong padahal ada perubahan → hubungkan server; log dibaca dari server, bukan dari perangkat.
- Uji latensi gagal → periksa alamat server dan koneksi internet, lalu ulangi.

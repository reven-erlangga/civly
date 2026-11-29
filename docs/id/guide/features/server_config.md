# Koneksi Server

Menghubungkan Civly ke server agar data bisa disinkronkan antar perangkat.

## Yang perlu disiapkan
- Alamat server dari pengelola, misalnya `https://api.civly.id`.

## Langkah
1. Buka **Preferensi → Konfigurasi Server**.
2. Isi **URL Server**.
3. Klik **Simpan**. Aplikasi langsung mencoba mengirim antrean perubahan.

Bila jendela **Konfigurasi Server** muncul sendiri (misalnya setelah reset), isi **Alamat URL Server** lalu pilih **Hubungkan**, atau pilih **Gunakan Offline**.

## Hasilnya
Indikator di bilah status berubah menjadi **Online** dan waktu **Terakhir Sinkron** diperbarui. Perubahan baru mulai dikirim ke server.

## Perhatian
- Semua fitur tetap bisa dipakai tanpa server; hanya sinkronisasi yang tidak berjalan.
- Alamat yang salah membuat aplikasi tetap **Offline**; gunakan format `http://ip:port` atau `https://domain.com`.
- Data yang sudah ada di perangkat tidak dihapus saat menghubungkan server.

## Kalau bermasalah
- Status tetap **Offline** → periksa alamat server, koneksi jaringan, dan apakah server sedang berjalan.
- Perubahan tidak terkirim → buka panel **Aktivitas** dan lihat item **Tertunda** atau **Gagal**.

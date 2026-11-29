# Status Sinkronisasi

Menunjukkan apakah Civly terhubung dan apakah perubahan sudah terkirim ke server.

## Yang perlu disiapkan
- Server yang sudah diatur di **Preferensi → Konfigurasi Server**.

## Langkah
1. Lihat bilah status di bawah jendela: **Online**, **Offline**, atau **Menyinkronkan...**, beserta waktu **Terakhir Sinkron**.
2. Klik ikon sinkronisasi di bilah atas untuk membuka panel **Aktivitas**.
3. Periksa status setiap item: **Tertunda**, **Menyinkronkan...**, **Tersinkron**, atau **Gagal**.
4. Klik **Riwayat** untuk melihat catatan sinkronisasi sebelumnya.

## Hasilnya
Saat koneksi kembali, antrean diproses otomatis dan status berubah menjadi **Tersinkron**. Pengiriman ulang tidak membuat data ganda.

## Perhatian
- **Offline** bukan kesalahan; perubahan tetap tersimpan dan menunggu.
- Angka pada ikon menunjukkan jumlah item yang masih tertunda.

## Kalau bermasalah
- Item tetap **Gagal** → periksa koneksi dan alamat server, lalu mulai ulang aplikasi agar antrean diproses lagi.
- Sinkron berjalan terus tanpa selesai → tunggu; jumlah data besar butuh waktu, jangan menutup aplikasi.

> Detail teknis: [Sinkronisasi](/id/developer/features/sync)

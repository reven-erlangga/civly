# Notifikasi & Aturan Pengingat

Modul Notifikasi menyediakan pusat pemberitahuan dalam aplikasi, notifikasi sistem desktop native, preferensi suara, dan aturan pengingat otomatis.

## Fitur Utama

- **Pusat Notifikasi Aplikasi**: Panel samping kanan yang menampilkan daftar notifikasi yang belum dibaca dan riwayat aktivitas.
- **Notifikasi Native Desktop**: Terintegrasi langsung dengan Notification Center macOS dan Windows melalui plugin desktop Tauri.
- **Aturan Notifikasi (Rules Engine)**:
  - `Pengingat Tugas / Milestone`: Menembakkan pengingat otomatis sebelum batas waktu tugas (mis. 5 menit, 15 menit, 1 jam, 1 hari sebelumnya).
  - `Status Sinkronisasi`: Memberi tahu status keberhasilan atau kegagalan sinkronisasi background.
  - `Lisensi & Keamanan`: Notifikasi masa aktif lisensi dan status koneksi hardware fingerprint.
- **Pengaturan Suara & Jam Hening**: Pengaturan nada dering notifikasi serta mode hening.

## Mengatur Aturan Notifikasi

1. Buka **Pengaturan** -> **Preferensi**.
2. Masuk ke bagian **Notification Rules**.
3. Atur waktu pengingat (*lead time*) untuk tugas dan aktifkan kanal notifikasi yang diinginkan.

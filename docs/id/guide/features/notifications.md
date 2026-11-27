# Notifikasi & Aturan Pengingat

Modul Notifikasi menyediakan pusat pemberitahuan dalam aplikasi, notifikasi sistem desktop native, preferensi suara, dan aturan pengingat otomatis.

## Fitur Utama

- **Pusat Notifikasi Aplikasi**: Panel samping kanan yang menampilkan daftar notifikasi yang belum dibaca dan riwayat aktivitas.
- **Notifikasi Native Desktop**: Terintegrasi langsung dengan Notification Center macOS dan Windows melalui plugin desktop Tauri.
- **Aturan Notifikasi (Rules Engine)** (disimpan lokal):
  - `Pengingat Tugas`: pengingat otomatis sebelum tugas jatuh tempo (lead time bisa diatur).
  - `System Alerts`: peristiwa sinkronisasi, backup, dan sistem.
  - `General`: notifikasi aplikasi umum.
- **Toggle desktop per aturan**: setiap aturan bisa mengaktifkan/menonaktifkan notifikasi desktop native secara terpisah.

## Mengatur Aturan Notifikasi

1. Buka **Pengaturan** -> **Preferensi**.
2. Masuk ke bagian **Notification Rules**.
3. Atur waktu pengingat (*lead time*) untuk tugas dan aktifkan kanal notifikasi yang diinginkan.

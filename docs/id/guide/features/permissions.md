# Izin & Onboarding

Saat pertama kali aplikasi dijalankan, Civly meminta izin sistem yang dibutuhkan:

- **Mikrofon** — untuk merekam komentar suara pada dokumen.
- **Notifikasi** — untuk peringatan/pemberitahuan sistem.

## Alur Izin

1. Setelah *Setup Wizard* selesai, dialog **Izin Diperlukan** muncul.
2. Pilih **Izinkan** atau **Tolak** untuk masing-masing izin.
3. Keputusan tersimpan dan bisa diubah kapan saja di **Preferensi → Keamanan & Izin**, atau melalui tombol **Reset Izin**.

## macOS

- **Mikrofon**: aplikasi menyertakan `NSMicrophoneUsageDescription`, sehingga macOS menampilkan dialog izin sistem saat `getUserMedia` dipanggil. Jika sebelumnya ditolak di tingkat sistem, buka *System Settings → Privacy & Security → Microphone* dan aktifkan Civly, lalu klik **Minta Izin** lagi di aplikasi.
- **Notifikasi**: menggunakan `tauri-plugin-notification` yang memicu dialog izin macOS secara otomatis.

## Status yang Tampil

- **Diizinkan / Aktif** — izin diberikan.
- **Belum Diizinkan / Nonaktif** — izin ditolak atau belum diputuskan.

> [!IMPORTANT]
> Keputusan izin di aplikasi tidak selalu sinkron dengan pengaturan sistem. Jika aplikasi menampilkan "Diizinkan" tetapi fitur tidak berfungsi, periksa pengaturan privasi sistem operasi.

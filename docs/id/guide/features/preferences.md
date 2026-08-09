# Preferensi

Halaman Preferensi (`/settings`) mengatur pengalaman penggunaan aplikasi. Buka melalui menu samping **Administrasi → Preferensi**.

## Konfigurasi Server

- **URL Server** — alamat backend Civly (GraphQL). Kosongkan untuk mode offline (data hanya lokal).
- Tombol **Simpan** menyimpan URL; aplikasi langsung mencoba sinkronisasi.

## Personalisasi

- **Ukuran Font** — Kecil / Sedang / Besar. Berlaku global di seluruh aplikasi (termasuk teks berukuran tetap) dengan menskalakan antarmuka.
- **Tata Letak Halaman** — Kiri / Tengah / Kanan / Penuh. Menentukan posisi konten halaman pada layar lebar.
- **Bahasa** — Bahasa Indonesia / English.

## Keamanan & Izin

- **PIN / Kunci Berkas** — aktifkan proteksi file dengan PIN; "Hapus Semua PIN" membersihkan semua kunci.
- **Notifikasi** — status izin, tombol "Minta Izin" dan "Uji Notifikasi".
- **Mikrofon** — status izin mikrofon (untuk rekam komentar suara) dan tombol "Minta Izin".

> [!IMPORTANT]
> Pada macOS, izin mikrofon memerlukan deskripsi penggunaan (`NSMicrophoneUsageDescription`) yang sudah disertakan di build. Jika izin ditolak di tingkat sistem, gunakan **Reset Izin** lalu minta ulang.

## Pembaruan

Bagian **Pembaruan** menampilkan versi klien dan tombol pengecekan update. Update juga bisa dicek dari menu aplikasi (**File → Check for Updates…**).

## Reset Lanjutan

- **Reset Izin** — mengatur ulang keputusan izin notifikasi/mikrofon.
- **Reset Server** — menghapus konfigurasi URL server dan meminta konfigurasi ulang.

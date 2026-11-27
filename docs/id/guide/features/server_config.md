# Konfigurasi Server

Civly dapat berjalan **offline** (data tersimpan lokal di perangkat) atau **terhubung** ke server backend Civly untuk sinkronisasi multi-perangkat.

## Menyimpan URL Server

1. Buka **Preferensi → Konfigurasi Server**.
2. Masukkan URL backend, contoh: `http://127.0.0.1:8080` atau `https://api.civly.id`.
3. Klik **Simpan** — aplikasi langsung mencoba memproses antrian sinkronisasi.

Atau saat **Setup Wizard** pertama kali (langkah 4), URL server bisa diisi sebelum aplikasi digunakan.

## Mode Offline

Kosongkan URL server untuk mode offline:

- Semua data (perusahaan, pengadaan, event, dokumen, catatan) tersimpan di **SQLite lokal**.
- Antrian sinkronisasi menunggu hingga aplikasi kembali online.
- Sinkronisasi online tidak tersedia sampai server diisi; semua fitur lokal (termasuk backup) tetap berjalan.

## Reset Server

Di **Preferensi → Reset Lanjutan**, tombol **Reset Server** menghapus URL tersimpan dan meminta konfigurasi ulang.

> [!NOTE]
> URL server tidak wajib diisi. Pengguna tanpa server tetap dapat menggunakan seluruh fitur dasar secara lokal.

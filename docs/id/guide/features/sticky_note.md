# Catatan Tempel

Catatan Tempel adalah kanvas catatan bebas yang bersifat lokal. Catatan terikat
ke **device fingerprint** yang dikirim di setiap request, sehingga setiap
perangkat hanya melihat catatannya sendiri — tanpa license key atau akun.

## Cara kerja

1. Aplikasi desktop mengirim header device fingerprint (`X-Machine-UUID`,
   `X-Motherboard-UUID`, `X-CPU-ID`, `X-System-UUID`, `X-Disk-Serial`,
   `X-MAC-Address`) di setiap request catatan tempel.
2. Backend menyimpan fingerprint bersama catatan dan memfilter list, update,
   serta delete berdasarkan fingerprint tersebut.
3. Secara lokal, catatan tersimpan lebih dulu di SQLite/preferensi desktop dan
   disinkronkan saat server dikonfigurasi.

## Fitur

- **Local-first**: catatan bisa dibuat dan diedit tanpa server sama sekali.
- **Isolasi per perangkat**: perangkat lain dengan fingerprint berbeda tidak
  pernah melihat catatan ini.
- **Kustomisasi warna**: catatan mendukung kode hex atau referensi warna.
- **Kontrol limit**: pengambilan data bisa dibatasi agar render lebih cepat.
- **Hapus semua**: satu aksi menghapus seluruh catatan untuk perangkat ini.

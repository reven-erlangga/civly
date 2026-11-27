# Upload & Kompresi

Fitur Upload menangani lampiran berkas:

- Menghasilkan **token upload langsung ImageKit** yang aman (REST `POST /api/upload`).
- Mengompresi **PDF berukuran besar** menggunakan pemrosesan aliran byte base64.
- Menyediakan pola untuk melampirkan berkas ke entitas seperti dokumen pengadaan dan record dokumen.

## Alur di Desktop

1. Di detail pengadaan, seret berkas ke area **Dokumen & Berkas**.
2. Berlisensi: berkas diunggah ke ImageKit melalui backend; metadata (nama, ukuran, mime) disimpan dan URL dokumen dikembalikan.
3. Daftar dokumen menampilkan berkas dengan aksi buka/bagikan/cetak/hapus.

> [!IMPORTANT]
> Endpoint upload **tanpa guard auth** — perlakukan token sebagai mekanisme kontrol akses.

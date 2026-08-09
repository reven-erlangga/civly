# Fitur Pengadaan (Procurement)

Fitur Pengadaan mengelola proyek pengadaan konstruksi/pemerintah secara menyeluruh: data umum, kontak pejabat, milestone (tugas), aset, dokumen, event, dan jejak audit.

## Membuat Pengadaan

1. Buka **Pengadaan** di menu samping, klik **Buat Proyek Baru**.
2. Lengkapi wizard 3 langkah:
   - **Overview** — nama (wajib), deskripsi, nama penyedia jasa, prioritas, kategori, mata uang, lokasi, progres.
   - **Plan** — budget (wajib) dan tanggal (mulai, tenggat).
   - **Pengadaan** — nama/jabatan pejabat (wajib), telepon, email, catatan.
3. Simpan — item langsung tersimpan di SQLite lokal dan disinkronkan ke backend saat online.

## Tampilan Detail

Klik pengadaan untuk membuka halaman detail:

- **Informasi umum** — deskripsi, penyedia jasa, budget, tanggal, lokasi, catatan (kolom tanpa data disembunyikan).
- **Kartu pejabat** — nama, jabatan, dan aksi cepat telepon/email (hanya jika tersedia).
- **Dokumen** — unggah, buka, bagikan, cetak, kunci (PIN), dan hapus per berkas.
- **Tugas (Milestone)** — tambah/centang/edit/hapus, tersinkron sebagai milestone.
- **Aset** — nama, spesifikasi, jumlah, satuan.
- **Event** — jadwalkan rapat tindak lanjut terkait pengadaan.
- **Linimasa aktivitas** — jejak audit perubahan.

## Menu Klik Kanan

Kartu dan item detail mendukung klik kanan: **Buka, Properties, Edit, Log Aktivitas, Hapus** (hapus memerlukan konfirmasi).

## Dokumen

- **Berlisensi**: unggahan dikirim ke backend (`/api/upload`), dapat dibuka lewat URL-nya (ImageKit) dengan preview PDF asli.
- **Tidak berlisensi**: berkas dilacak lokal dengan enkripsi PIN opsional.
- Aksi per berkas: **Buka** (preview/viewer eksternal), **Bagikan** (salin link + buka), **Cetak** (buka di viewer), **Hapus**.

## Sinkronisasi

Semua CRUD bersifat offline-first: SQLite lokal dulu, lalu sinkron GraphQL dengan idempotency key. Penghapusan ditombstone lokal sampai backend mengonfirmasi.

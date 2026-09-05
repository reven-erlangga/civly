# Manajemen Proyek & Klien

Modul Manajemen Proyek memungkinkan organisasi proyek multi-tenant, keterkaitan klien, pemantauan anggaran, dan pengelolaan data yang mendukung operasi offline.

## Fitur Utama

- **Pelacakan Proyek**: Mengelola proyek dengan kode unik, alokasi anggaran, tenggat waktu, dan tingkat prioritas.
- **Asosiasi Klien & Mitra**: Menghubungkan proyek dengan klien, instansi/perusahaan, dan penyedia jasa.
- **Siklus Status**: Memantau status mulai dari `Planning`, `In Progress`, `On Hold`, `Completed`, hingga `Cancelled`.
- **Form Modal Terpadu**: Pembuatan dan penyuntingan data proyek secara cepat menggunakan komponen form modal.
- **Sinkronisasi Offline-First**: Setiap perubahan disimpan langsung di SQLite lokal dan otomatis disinkronkan ke backend via GraphQL saat terhubung ke jaringan.

## Alur Penggunaan

1. Buka menu **Proyek** pada sidebar desktop.
2. Klik tombol **Buat Proyek** untuk membuka form modal.
3. Isi informasi proyek:
   - **Nama & Kode Proyek**: Identitas unik dan judul proyek.
   - **Anggaran & Mata Uang**: Alokasi dana yang dianggarkan.
   - **Jadwal & Deadline**: Tanggal mulai dan estimasi penyelesaian.
   - **Penyedia Jasa & Prioritas**: Rekanan kerja dan urgensi proyek.
4. Klik **Simpan** untuk menyimpan data secara instan.

## Menu Klik Kanan & Aksi Cepat

Klik kanan pada kartu proyek menyediakan akses cepat untuk:
- **Buka Detail**: Melihat milestone, aset, dan berkas terkait.
- **Edit**: Mengubah rincian dan status proyek.
- **Properti**: Menampilkan metadata pembuatan dan status sinkronisasi.
- **Hapus**: Memindahkan proyek ke Trash (penghapusan aman yang dapat dipulihkan).

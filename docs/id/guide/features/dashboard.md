# Dashboard

Dashboard adalah halaman pertama yang tampil saat aplikasi dibuka. Dashboard menampilkan **data nyata** dari seluruh fitur (bukan data contoh), sehingga angka yang terlihat selalu sesuai dengan data tersimpan.

## Kartu Statistik

- **Total Proyek** — jumlah proyek (fitur *Projects*) + pengadaan (fitur *Procurement*).
- **Proyek Aktif** — proyek/pengadaan berstatus `Active`.
- **Mitra Kontraktor** — jumlah perusahaan terdaftar.
- **Tiket Dukungan** — jumlah tiket maintenance.

## Distribusi Status Proyek

Menampilkan komposisi status (Aktif, Perencanaan, Selesai, Dibatalkan) dari gabungan proyek & pengadaan dalam bentuk bilah progres.

## Tindakan Cepat

Tombol pintasan untuk membuka halaman **Proyek**, **Perusahaan**, dan **Tiket**.

## Proyek Terbaru & Tiket Aktif

- **Proyek Terbaru** — 4 item terbaru (proyek + pengadaan) diurutkan berdasarkan tanggal pembaruan; klik untuk membuka detailnya.
- **Tiket Aktif** — daftar tiket terbaru; klik "Kelola Tiket" untuk membuka halaman tiket.

> [!NOTE]
> Jika belum ada data, dashboard menampilkan angka `0` dan pesan kosong — ini menandakan data memang belum ada, bukan kegagalan aplikasi.

## Tata Letak

Dashboard mengikuti preferensi **Page Layout** (kiri/tengah/kanan/penuh) yang diatur di *Preferensi*, dan grid kartu menyesuaikan lebar konten secara otomatis (responsif).

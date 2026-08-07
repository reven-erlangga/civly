# Pencarian (Smart Quick Search)

Pencarian global dapat dibuka dengan:

- Mengklik kotak **Smart Quick Search** di bilah navigasi atas, atau
- Menekan **⌘ + K** (macOS) / **Ctrl + K**.

## Cara Menggunakan

1. Ketik kata kunci (minimal 1 karakter; pencarian server aktif mulai 2 karakter).
2. Hasil lokal tampil langsung: navigasi menu, **perusahaan**, **pengadaan**, **proyek**, dan file lampiran dari pengadaan yang pernah dibuka.
3. Jika aplikasi **teraktivasi** dan server terkonfigurasi, hasil dari backend (pencarian pintar) ditambahkan di bawah hasil lokal.
4. Navigasi dengan **↑/↓** dan pilih dengan **Enter**, atau klik hasilnya. **Esc** menutup pencarian.

## Jenis Hasil

| Kategori | Sumber | Aksi |
|---|---|---|
| Navigasi menu | lokal | membuka halaman |
| Perusahaan | database lokal SQLite | membuka halaman Perusahaan |
| Pengadaan | SQLite + backend | membuka detail pengadaan |
| Proyek | backend (GraphQL) | membuka detail proyek |
| Berkas | lampiran lokal yang pernah dibuka | membuka preview berkas |
| Hasil server | backend (saat berlisensi) | membuka halaman tujuan |

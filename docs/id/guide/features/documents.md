# Dokumen & Penampil Berkas

Area **Dokumen** (`/files`) adalah ruang kerja dokumen lokal. Berfungsi penuh secara offline dan menjadi tempat menjelajah, mengunggah, serta melihat pratinjau berkas di luar pengadaan.

## Pohon folder

Dokumen dikelompokkan ke dalam folder. Memilih **All** menampilkan semua dokumen; memilih folder memfilter daftar. Metadata folder dan dokumen disimpan lokal terlebih dahulu.

## Upload

- Gunakan tombol upload atau seret berkas ke area drop zone.
- Offline: berkas disimpan lokal beserta metadatanya.
- Online: berkas diunggah melalui `POST /api/upload` dan URL hasilnya disimpan bersama metadata.

Lihat [Upload & Kompresi](/id/guide/features/upload) untuk aturan backend.

## Pratinjau

Membuka dokumen akan merendernya di tab **Doc Viewer** full-bleed:

| Jenis | Renderer |
|---|---|
| PDF | `PdfPage` |
| Gambar | `ImagePage` |
| Excel | `ExcelPage` |
| Teks biasa | `TxtPage` |

## Komentar & highlight

Penampil menyediakan sidebar komentar dan highlight teks (kuning/hijau). Highlight disimpan per dokumen/berkas di store `highlight` dan dipersistenkan melalui `localStorage`.

## Berkas terkunci

Berkas dapat dikunci. Berkas terkunci harus dibuka kuncinya untuk sesi tersebut sebelum plaintext-nya bisa dibaca; lihat [Kunci Berkas & Enkripsi](/id/guide/features/file_lock).

## Penghapusan

Dokumen yang dihapus masuk ke [Trash](/id/guide/features/trash) terlebih dahulu dan bisa dipulihkan dari sana.

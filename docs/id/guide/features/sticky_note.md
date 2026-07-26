# Fitur Sticky Note


Fitur Sticky Notes memungkinkan pengguna menyimpan dan mengatur catatan teks yang terikat ke lisensi yang teraktivasi. Lisensi terdeteksi otomatis dari JWT access token — tidak perlu parameter manual `licenseKeyId`.

---

## Cara Kerja

1. Client mengirim `Authorization: Bearer <token>` di setiap request sticky note
2. `TokenGuard` memvalidasi JWT dan middleware `AuthenticatedLicense` mengekstrak `license_key_id` dari klaim `sub` token
3. Semua operasi sticky note otomatis terbatas pada lisensi tersebut
4. Catatan tempel terisolasi per lisensi — setiap perangkat hanya melihat catatannya sendiri

## Fitur Utama
- **Terautentikasi**: Semua operasi sticky note membutuhkan JWT access token yang valid.
- **Otomatis**: Catatan otomatis terikat ke lisensi dari token — tanpa ID manual.
- **Validasi Kepemilikan**: Operasi update dan hapus memverifikasi bahwa catatan milik lisensi yang terautentikasi.
- **Kustomisasi Warna**: Catatan mendukung kode hex atau referensi warna.
- **Kontrol Limit**: Pengambilan data bisa dibatasi untuk render UI yang lebih cepat.

## Alur

```mermaid
graph TB
    subgraph Client
        A[Aplikasi Frontend]
        B["Authorization: Bearer &lt;token&gt;"]
    end

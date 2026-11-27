# Kunci Berkas & Enkripsi (Dokumen Procurement)

Fitur **Kunci Berkas** memungkinkan Anda mengenkripsi berkas dokumen procurement per file dengan **PIN 6 digit**. Fitur ini **offline-first** dan bekerja **tanpa serial number / aktivasi** karena semua enkripsi terjadi **di sisi klien** (di browser melalui Web Crypto).

## Mengapa sisi klien?

Civly mendukung mode lokal-only (tanpa internet) dan perangkat tanpa registrasi serial. Karena berkas harus tetap bisa dienkripsi/dibuka secara offline dan tanpa aktivasi, **backend tidak bisa** menjadi sumber kunci enkripsi. Karena itu:

- Enkripsi menggunakan **AES-GCM (256-bit)**, kunci diturunkan dari PIN Anda via **PBKDF2** (SHA-256, 100 ribu iterasi).
- Plaintext tidak pernah meninggalkan perangkat, dan tidak pernah menyentuh backend.
- Saat berlisensi & online, backend hanya menyimpan **ciphertext** — tidak dapat membaca berkas.
- Default adalah **tidak terenkripsi**: mengunci bersifat opsional per file, jadi berkas yang sudah ada tidak terpengaruh.

## Cara kerja

```mermaid
flowchart TD
    A[User menyetel PIN 6 digit pada berkas] --> B[PBKDF2 menurunkan kunci AES-256]
    B --> C[Enkripsi konten + teks OCR di sisi klien]
    C --> D[Simpan blob ciphertext secara lokal (offline)]
    D --> E[Tandai berkas terkunci]
    E --> F[Preview memerlukan PIN]
    F -->|PIN benar| G[Turunkan kunci lagi, dekripsi untuk sesi ini]
    F -->|PIN salah| H[GCM auth gagal - akses ditolak]
```

### Mengunci berkas
1. Di detail procurement/proyek, klik ikon **kunci** di samping berkas.
2. Masukkan **PIN 6 digit**.
3. Konten berkas (dan teks OCR bila ada) dienkripsi dan plaintext dihapus dari memori. Ciphertext disimpan ke store offline lokal.

### Membuka / preview
1. Membuka berkas terkunci menampilkan prompt PIN.
2. Masukkan PIN yang benar — kunci diturunkan lagi dan konten didekripsi **untuk sesi tersebut**.
3. Plaintext disimpan di memori saja; dienkripsi/dibersihkan ulang saat tab ditutup.

## Catatan keamanan

- **Lupa PIN?** Data tidak dapat dipulihkan. Tidak ada reset di server karena kunci tidak pernah disimpan di server. Ini trade-off standar enkripsi end-to-end.
- Setiap berkas mendapat **IV acak**, sehingga mengenkripsi konten yang sama dua kali menghasilkan ciphertext berbeda.
- Format envelope: `salt(16) | iv(12) | ciphertext+tag`, base64url.

## File

| File | Peran |
|------|------|
| `desktop/src/lib/utils/crypto.util.ts` | Derivas kunci PBKDF2, enkripsi/dekripsi AES-GCM, hash PIN & validasi |
| `desktop/src/lib/services/file-lock.service.ts` | `lockFile` / `unlockFile` / `verifyFilePin`, persistensi blob offline |
| `desktop/src/lib/stores/file-lock/file-lock.store.ts` | Cache plaintext per sesi + aksi lock |
| `desktop/src/features/management/procurement/pages/ProcurementDetail.svelte` | UI lock/unlock (modal PIN 6 digit) |
| `desktop/src/features/management/procurement/pages/ProcurementFilePreview.svelte` | Gate PIN + dekripsi sebelum preview |

## Testing

```bash
npx vitest run src/lib/utils/crypto.util.test.ts
```
Mencakup validasi PIN, round-trip enkripsi/dekripsi, IV acak, penolakan PIN salah, dan hash deterministik.

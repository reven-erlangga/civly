# Arsitektur Keamanan

> Audiens: developer. Detail lengkap (kode guard, contoh request, hasil pentest) ada di [Security Architecture (EN)](/developer/features/security).

## Ringkasan

| Area | Mekanisme | Lokasi |
|---|---|---|
| Autentikasi | JWT access token + refresh token (hash disimpan di DB) | `app/src/features/auth/` |
| Guard query/mutation | `TokenGuard` | `app/src/features/auth/guard.rs` |
| Isolasi tenant | `AdminUser` per pengadaan | `app/src/features/procurement/auth.rs` |
| Sanitasi output | Sanitizer HTML (cegah stored XSS) | `app/src/services/sanitize.rs` |
| Validasi upload | Tipe & ukuran berkas | `app/src/services/upload_validator.rs` |
| CORS | Fairing khusus + preflight | `app/src/cors.rs` |

## Endpoint publik vs terproteksi

- **Publik:** login/refresh, upload REST (`/api/upload`), serta query/mutation fitur dasar (company, project) — desktop tetap bisa dipakai tanpa login.
- **Terproteksi:** operasi yang membutuhkan identitas admin/pengadaan memakai `TokenGuard`/`AdminUser`.
- **Tanpa lisensi di backend:** tier (Basic/Subscription) hanya dicek di desktop (`desktop/src/shared/utils/sync/gate.util.ts`), bukan di server.

## Upload berkas

1. Nama & MIME divalidasi (`upload_validator.rs`).
2. Ukuran dibatasi sebelum diproses.
3. PDF dikompres, lalu dikirim ke ImageKit.
4. Respons tidak menyertakan kredensial storage.

## Catatan implementasi

- Refresh token disimpan sebagai hash, bukan plaintext.
- Header device fingerprint (`X-Machine-UUID`, dst.) dipakai untuk scoping fitur per perangkat, **bukan** untuk auth.
- CORS dikonfigurasi per origin aplikasi; jangan buka `*` untuk endpoint upload.

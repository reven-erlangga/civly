# Panduan Testing

> Audiens: developer. Versi lengkap dan contoh kode ada di [Testing Guide (EN)](/developer/testing).

## Ringkasan

Repo ini punya dua lapis pengujian:

| Lapis | Lokasi | Dijalankan dengan |
|---|---|---|
| Backend unit/integration (Rust) | `app/tests/`, `app/src/features/*/tests.rs` | `cargo test` di `app/` |
| Frontend unit (Vitest) | `desktop/src/**/*.test.ts` | `pnpm test` di `desktop/` |
| E2E browser (Playwright) | `desktop/tests/e2e/**/*.spec.ts` | `npx playwright test` di `desktop/` |
| E2E agentic | `desktop/tests/agentic/` | `pnpm test:e2e:agent` |

## Helper backend

`app/tests/test_helpers.rs` menyediakan helper bersama untuk membuat koneksi database uji dan data awal, sehingga test integrasi tidak perlu menyiapkan fixture sendiri.

## Menjalankan

```bash
# Backend
cd app
cargo test                 # semua
cargo test --lib nama_test # satu test

# Frontend
cd desktop
pnpm test                  # Vitest (src)
npx playwright test        # E2E browser
```

## Cakupan (coverage)

- Backend: `cargo tarpaulin`.
- Frontend: `pnpm test:coverage` (threshold ada di `desktop/vite.config.js`).

## Menulis test baru

- Backend: taruh test fitur di `features/<nama>/tests.rs`, gunakan helper yang sudah ada.
- Frontend: kolokasi `*.test.ts` di samping kode; mock service layer, bukan `invoke` langsung.
- E2E: tambahkan spec di `desktop/tests/e2e/<domain>/` dan pakai helper `prepareApp`/`waitForShell`.

Selalu sertakan kasus jalur error (bukan hanya happy path).

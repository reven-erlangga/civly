# Civly PHP Backend (`app-php/`)

Port PHP (CodeIgniter 4.7 + `webonyx/graphql-php` + MySQL) dari backend Rust
(`app/`). Desktop (`desktop/`) jalan tanpa perubahan — schema GraphQL kompatibel 1:1.

## Syarat

- PHP 8.2+, ext `intl mbstring curl dom intl json pdo_mysql zip`, Composer
- MySQL 8 / MariaDB 10.6+ (DB `civly`), Redis (opsional — best-effort)

## Jalan lokal

```bash
cd app-php
cp .env .env  # sesuaikan DB/Redis/ImageKit (lihat .env)
composer install
php spark migrate
php spark db:seed CivlySeeder   # seed demo (idempotent)
php spark serve --port 8080
```

- GraphQL: `POST /graphql` · Playground: `GET /`
- Health: `GET /api/health`
- REST: `POST /api/upload`, `GET /api/update/:target/:versi`, CRUD `/api/banners`

## Test

```bash
composer test   # 51 tests (unit + integration, DB civly_test terisolasi)
```

## Cron backup (pengganti worker 12 jam Rust)

```cron
0 */12 * * * cd /path/app-php && php spark backup:run
```

## Deploy shared hosting

1. Upload isi folder (tanpa `writable/`), arahkan docroot ke `public/`
2. Isi env di panel hosting: `database.default.*`, `REDIS_URL` (boleh kosong),
   `IMAGEKIT_*`, `BACKUP_DIR`
3. Jalankan sekali via cron/SSH: `php spark migrate && php spark db:seed CivlySeeder`
4. Daftarkan cron backup di atas

## Struktur

- `app/GraphQL/` — SDL (`schema.graphqls`) + builder + dispatcher
- `app/Features/*/` — service per fitur (mirror `app/src/features/*`)
- `app/Libraries/` — Idempotency, PcFingerprint, AdminUser, CacheClient,
  Sanitize, UploadValidator, ImageKitClient, VersionCompare, MlpWeights
- `app/Database/Migrations/` — 12 file (port 20 file sqlx, versi kembar digabung)
- `app/Database/Seeds/CivlySeeder.php` — seed + backfill idempotent
- `app/Commands/BackupRun.php` — `spark backup:run`

Catatan paritas: MongoDB tidak dipindah (write-only, tak pernah dibaca);
partial unique `(client_id, name)` ditegakkan di service; `uploadAuth` stub
kosong seperti Rust; `bannersStream` resolve satu-tembak (desktop memakai
HttpLink — error di-swallow seperti perilaku Rust).

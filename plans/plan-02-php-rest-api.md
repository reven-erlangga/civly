# Plan-02 (FINAL) — Rewrite Backend Rust → CodeIgniter 4 + GraphQL + MySQL (`app-php/`)

> **Status:** SELESAI 2026-12-13 — semua sesi dieksekusi, `composer test` hijau
> (51 tests, 347 assertions). Folder `app-php/` untracked (tinggal `git add`).
> **Scope:** backend saja di folder baru `app-php/`. `app/` (Rust) dan `desktop/` **TIDAK diubah**.
> **Menggantikan** versi REST+Postgres sebelumnya di file ini.

---

## 1. Goal

Membangun ulang seluruh fungsi backend `app/` (Rust/Rocket/async-graphql, ±16.500 LOC,
16 fitur, 20 file migrasi) sebagai **API PHP di `app-php/`** yang:

1. **Menyajikan GraphQL yang kompatibel 1:1 dengan backend Rust** — desktop Apollo
   (`desktop/`, 47+ file graphql, `HttpLink` murni) jalan **tanpa perubahan**: 34 Query,
   41 Mutation, 1 Subscription = **76 root field**, nama field camelCase, enum verbatim,
   argumen + default sama persis.
2. **Mempertahankan semua endpoint REST Rust** dengan path identik
   (`/api/health`, `/api/upload`, `/api/update/:target/:versi`, 6 route banner CRUD).
3. **Pakai MySQL** (bukan Postgres) agar bisa deploy ke **shared hosting PHP murah**.
4. Punya **test PHPUnit lengkap** (unit + integration) yang langsung bisa dijalankan.

**Keputusan yang sudah dikunci bersama user:**
- Stack: CI4 + `webonyx/graphql-php` (bukan Flask — Flask tetap butuh VPS, tujuan hosting murah tidak tercapai).
- DB: MySQL (bukan Postgres eksternal — biar satu paket shared hosting).
- Response REST baru: envelope `{success, data, error}` snake_case (ikut pola banner REST Rust).
- MongoDB **tidak dipindah** (write-only mirror di `document/service.rs`, tidak pernah dibaca).
- Backend dulu; desktop tidak disentuh.

---

## 2. Stack

| Asal (Rust) | Pengganti (PHP) | Catatan |
|---|---|---|
| Rocket 0.5.1 | CodeIgniter 4.7.7 (appstarter) | routing `app/Config/Routes.php` |
| async-graphql 7.0.17 | `webonyx/graphql-php` ^15 | satu endpoint `POST /graphql` |
| SeaORM + sqlx | CI4 QueryBuilder + raw SQL | kode DB-agnostic sebisa mungkin |
| PostgreSQL | **MySQL 8 / MariaDB 10.6+** | adaptasi skema §5 |
| redis crate | `predis/predis` (pure PHP) | ext-redis tidak ada di mesin/lokal |
| mongodb crate | **dihapus** | tidak pernah dibaca |
| reqwest + ImageKit | CI4 `CurlRequest` | REST ImageKit tetap sama |
| lopdf (`compressPdf`) | zlib PHP (kompresi ulang stream FlateDecode) | output tetap PDF valid & lebih kecil |
| tokio backup worker 12 jam | `spark backup:run` + cron | `0 */12 * * *` |
| sqlx migrations | CI4 Migrations (`app/Database/Migrations/`) | 20 file Rust → 19 file PHP |

Env: `DATABASE_URL` (format MySQL), `REDIS_URL`, `IMAGEKIT_PUBLIC_KEY`,
`IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`, `IMAGEKIT_UPLOAD_URL`, `BACKUP_DIR`.
`MONGO_URL`/`MONGO_URI` **dihapus**.

---

## 3. Files to Change — semua BARU di `app-php/`

```
app-php/
├── composer.json          — codeigniter4/framework ^4.7, webonyx/graphql-php ^15,
│                            predis/predis, ramsey/uuid, phpunit
├── phpunit.xml.dist
├── .env                   — DATABASE_URL, REDIS_URL, IMAGEKIT_*, BACKUP_DIR, baseURL
├── spark
├── public/.htaccess       — rewrite shared hosting
├── app/
│   ├── Config/{Routes,Database,Cors}.php
│   ├── Controllers/
│   │   ├── Graphql.php    — POST /graphql (+ GET playground)
│   │   └── Api/           — Health, Upload, Banner (6), Updater, BackupTrigger?
│   ├── GraphQL/
│   │   ├── Schema.php     — rakitan Query/Mutation/Subscription (webonyx)
│   │   ├── Types/         — ±25 object/input/enum (Company, Procurement, Banner, …)
│   │   ├── Queries/       — 14 resolver Query per fitur
│   │   └── Mutations/     — 10 resolver Mutation per fitur (+subscription banner)
│   ├── Features/<fitur>/  — Service (logic) per fitur, mirror app/src/features/*:
│   │     activity/ backup/ banner/ company/ contact/ document/ event/
│   │     procurement/ search/ sticky_note/ trash/ updater/ upload/ logs/ metrics/
│   ├── Libraries/
│   │   ├── Idempotency.php     — header Idempotency-Key, Redis SETEX 86400 (5 key)
│   │   ├── PcFingerprint.php   — 6 header digabung ":" (urutan persis Rust)
│   │   ├── AdminUser.php       — X-Admin-User-Id opsional, fallback local superadmin
│   │   ├── CacheClient.php     — key_for_query/key_for_id/get_or_set/invalidate (TTL 30/120 dtk)
│   │   ├── Sanitize.php        — sanitize_html 3 pass (porting persis)
│   │   ├── UploadValidator.php — magic bytes PDF/PNG/JPEG/ZIP(docx,xlsx)
│   │   ├── ImageKitClient.php  — upload/download/delete + builder URL
│   │   │                         (transform/compress/convert presets persis)
│   │   └── ApiResponse.php     — envelope ok()/err() + filter CORS
│   ├── Database/
│   │   ├── Migrations/    — 19 file (序 §5)
│   │   └── Seeds/         — contacts/companies/tickets/procurement + backfill (INSERT IGNORE)
│   └── Commands/
│       └── BackupRun.php  — spark backup:run (export → ImageKit → INSERT backups)
└── tests/
    ├── Unit/              — tanpa DB (11 grup, §8)
    └── Integration/       — butuh MySQL + Redis lokal (mirror test Rust, §8)
```

**Tidak diubah:** `app/`, `desktop/`, `docs/`.

---

## 4. Kontrak API (checklist paritas — tidak boleh drift)

### 4.1 GraphQL — 76 root field, nama + argumen persis

| Fitur | Query | Mutation |
|---|---|---|
| activity | `activities(entityId, entityType)`, `activitiesByProcurement(procurementId)`, `allActivities(limit=50, offset=0)`, `allActivitiesFiltered(filter, limit, offset)` | — |
| backup | `backups` | `triggerBackup`, `restoreBackup(id)`, `deleteBackup(id)` |
| banner | `banners(isActive, search)` _(cache 30 dtk)_, `banner(id)` _(cache 120 dtk)_, `activeBanners` _(fingerprint)_ | `createBanner`, `updateBanner`, `toggleBannerActive`, `deleteBanner`, `markBannerViewed(bannerId)` _(fingerprint)_ |
| company | `companies`, `company(id)` (+relasi `email/phone/fax`), `companiesSearch(query)` | `createCompany(companyData)`*, `updateCompany(id, companyData)`, `deleteCompany(id)` |
| document | `documentsByIds(ids)` | `createDocument(input)` |
| event | `events(month, year)`, `eventsByIds(ids)` | `createEvent(input)`*, `updateEvent`, `deleteEvent` |
| logs | `logs` (Redis `civly:actions`, max 20) | — |
| metrics | `metrics` (`memoryMb`) | — |
| procurement | `clientTypes`, `clients`, `procurementTypes`, `procurementForms`, `procurements`, `procurementDetail(id)`, `officers`, `officerDetail(id)`, `procurementDocuments/Milestones/Assets/Activities(procurementId)` | `createClientType`, `createClient`, `createProcurementType`, `createProcurementForm`, `createOfficer`, `createProcurement(input)`*, `updateProcurement`, `deleteProcurement` (soft→trash), `add/deleteProcurementDocument`, `add/update/deleteProcurementMilestone`, `add/update/deleteProcurementAsset` |
| search | `smartSearch(input)` (min 2 char) | — |
| sticky_note | `listAllStickyNotes`, `listStickyNotes(limit)` † | `createStickyNote`*†, `updateStickyNote`†, `deleteStickyNote`†, `deleteAllStickyNotes`† |
| trash | `trashItems` | `restoreFromTrash(id:"type:uuid")`, `permanentlyDelete(id)` |
| updater | `releases` | `createRelease`, `deleteRelease` |
| upload | `uploadAuth` | `uploadFile(input base64)`, `compressPdf(pdfBase64)` |

`*` = `Idempotency-Key` → Redis `idempotency:{company,event,procurement,sticky_note,upload}:{key}` TTL 86400, replay response (key sama + payload beda → response original).
`†` = wajib `PcFingerprint`, kosong → error `"PC fingerprint not provided"`.
Subscription `bannersStream(isActive)` → diimplementasikan sebagai subscription webonyx
satu-tembak; desktop (HttpLink, tanpa WS link, error di-swallow) berperilaku sama seperti sekarang.

Enum verbatim: `Draft/Active/Completed/Cancelled`, `Low/Medium/High`, `Success/Failed/Restored`,
`Email/Phone/Fax`, `NationalIdentity/EmployeeIdentity`.

### 4.2 REST — path dipertahankan identik

| Method & Path | Fungsi |
|---|---|
| `GET /` → redirect playground | sama seperti Rust |
| `GET /api/health` | `{status, timestamp}` |
| `POST /api/upload` | multipart 50 MB → cek procurement → validasi → ImageKit → `assets` + `procurement_documents` + idempotency |
| `GET /api/update/:target/:currentVersion` | manifest Tauri (200 JSON / 204 kosong, compare versi dotted-numeric) |
| `GET /api/banners[?is_active]`, `GET /api/banners/:id`, `POST /api/banners`, `PUT /api/banners/:id`, `DELETE /api/banners/:id`, `PATCH /api/banners/:id/toggle` | envelope `{success,data,error}`, sanitize title/content, invalidate `banner:*` |

CORS: origin allowlist (`localhost:5173/8080/8081/1420`, `tauri://localhost`, `http://tauri.localhost`),
header mengizinkan `Idempotency-Key` + 6 header fingerprint + `X-I
...[truncated 6323 chars]
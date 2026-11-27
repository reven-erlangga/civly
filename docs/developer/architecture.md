# Architecture Overview

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | Rust + Rocket 0.5 | HTTP API server |
| **GraphQL** | async-graphql 7 | GraphQL schema & resolvers |
| **ORM** | sea-orm 1.1 + sqlx 0.8 | Database access (SeaORM for feature queries, sqlx for migrations & pagination) |
| **Database** | PostgreSQL 17 | Primary data store |
| **Cache** | Redis 8 | Caching, idempotency keys, session data |
| **Document Store** | MongoDB 8 | Document metadata & extracted text |
| **Image Hosting** | ImageKit | File upload CDN |
| **Auth** | JWT (jsonwebtoken) + refresh token + device fingerprint | Stateless auth; no license/activation in the backend |
| **Desktop** | Tauri 2 + Svelte 5 | Desktop application |
| **Frontend** | SvelteKit + TailwindCSS 4 | Web UI |
| **Testing** | cargo-tarpaulin | Code coverage |
| **Docs** | VitePress | Documentation site |

## Project Structure

```
civly/
├── app/                          # Backend (Rust/Rocket)
│   ├── migrations/               # SQLx migrations
│   ├── src/
│   │   ├── main.rs               # Entrypoint, Rocket launch
│   │   ├── graphql.rs            # GraphQL schema, query/mutation roots
│   │   ├── cors.rs               # CORS middleware
│   │   ├── idempotency.rs        # Idempotency-Key header extraction
│   │   ├── pagination.rs         # Generic pagination query engine
│   │   ├── test_helpers.rs       # Shared test infrastructure (cfg(test))
│   │   ├── entity/               # SeaORM entity models (20 tables)
│   │   ├── features/             # Feature modules (18 features)
│   │   ├── repository/           # Repository pattern (8 repos)
│   │   └── services/             # Shared services (Redis, ImageKit, etc.)
│   └── planning.md
├── desktop/                      # Frontend (Svelte 5 + Tauri 2)
│   ├── src/
│   │   ├── routes/               # SvelteKit pages
│   │   ├── features/             # Feature modules with stores/services
│   │   └── app.html
│   └── src-tauri/                # Tauri Rust backend
└── docs/                         # VitePress documentation
```

## Request Flow

```
┌──────────┐     ┌──────────────┐     ┌─────────────┐
│  Client   │────▶│  Rocket      │────▶│  GraphQL    │
│ (Desktop) │     │  HTTP Server │     │  Schema     │
│ (Browser) │     │  :8080       │     │  Resolvers  │
└──────────┘     └──────────────┘     └──────┬──────┘
                                             │
                                    ┌────────▼────────┐
                                    │  TokenGuard      │
                                    │  (JWT + FP)     │
                                    └────────┬────────┘
                                             │
                                    ┌────────▼────────┐
                                    │  Service Layer   │
                                    │  (Business Logic)│
                                    └──┬─────┬──────┬──┘
                                       │     │      │
                              ┌────────▼┐ ┌──▼───┐ ┌▼────────┐
                              │PostgreSQL│ │Redis │ │ MongoDB │
                              │ (SeaORM) │ │Cache │ │ Document │
                              └──────────┘ └──────┘ └─────────┘
```

## Authentication & Authorization Flow

- **Access token:** JWT signed by the backend, sent as
  `Authorization: Bearer <JWT>`.
- **Refresh token:** stored hashed in the database and rotated on refresh.
- **Device fingerprint:** `X-Machine-UUID`, `X-Motherboard-UUID`, `X-CPU-ID`,
  `X-System-UUID`, `X-Disk-Serial`, `X-MAC-Address` are sent per request and used
  to scope per-device features (sticky notes, banner views). They are **not**
  tied to auth or licensing.
- **No license/activation concept in the backend.** Tier gating (`basic` vs
  subscription) lives in the desktop client, and online sync is the only gated
  capability.

## Offline-First & Tier Gating

**Prinsip inti:** aplikasi desktop **selalu bisa dipakai tanpa internet dan tanpa aktivasi**. Semua fitur (CRUD lokal, dokumen, event/kalender, backup) berjalan penuh secara lokal; hanya **sinkronisasi online** yang membutuhkan Subscription. Server URL bersifat **opsional** — tidak pernah memblokir penggunaan aplikasi.

### Basic (belum berlangganan)
| Fitur | Status |
|---|---|
| Company / Procurement CRUD | ✅ Local only |
| Documents, Events, Sticky Notes | ✅ Local only |
| Backup & Restore | ✅ Local only |
| Online sync | 🔒 Blokir |

### Konfigurasi Server (Opsional, Non-Blocking)
- Server URL **tidak wajib diisi** saat pertama kali aplikasi dibuka.
- Aplikasi tetap dapat digunakan **offline** tanpa URL server; fitur online (sinkronisasi) otomatis tidak aktif.
- Pengguna dapat mengatur / mengubah URL server kapan saja melalui **Settings → Preferences**.
- Modal konfigurasi server, jika muncul, dapat **dilewati** (tombol "Gunakan Offline").

### Offline-First Sync
```mermaid
flowchart LR
    A[User Action] --> B[Save to Tauri SQLite local queue]
    B --> C{Online & server configured?}
    C -->|Yes| D[Sync to Backend via GraphQL]
    C -->|No| E[Queue in Sync Queue]
    E --> F{Back online?}
    F -->|Yes| D
```


## Feature Modules

| Module | Queries | Mutations | Auth |
|--------|---------|-----------|------|
| **Company** | `companies`, `company`, `companies_search` | `create_company`, `update_company`, `delete_company` | TokenGuard |
| **Banner** | `banners`, `banner`, `active_banners` | `create_banner`, `update_banner`, `delete_banner`, `toggle_banner_active`, `mark_banner_viewed` | Mixed |
| **Event** | `events`, `events_by_ids` | `create_event` | TokenGuard |
| **Procurement** | `procurements`, `procurement_detail`, `officers`, `clients`, etc. | Full CRUD for procurements, documents, milestones, assets | TokenGuard |
| **Document** | `documents_by_ids` | `create_document` | TokenGuard |
| **Activity** | `activities`, `activities_by_procurement`, `all_activities` | (logged automatically) | TokenGuard |
| **Search** | `smart_search` | — | TokenGuard |
| **StickyNote** | `list_all_sticky_notes`, `list_sticky_notes` | CRUD | Mixed |
| **Upload** | `upload_auth` | `compress_pdf`, `upload_file` | TokenGuard (upload only) |
| **Backup** | `backups` | `trigger_backup`, `restore_backup` | TokenGuard |
| **Logs** | `logs` | — | Public |
| **Metrics** | `metrics` | — | Public |
| **Updater** | release lookup | `create_release` | Mixed |

## Database Schema Overview

**Core tables:** `companies`, `contacts`, `identifiers`, `officers`, `assets`

**Procurement:** `procurements`, `procurement_documents`, `procurement_milestones`, `procurement_assets`, `clients`, `client_types`, `procurement_types`, `procurement_forms`

**Support:** `events`, `banners`, `banner_views`, `sticky_notes`, `activities`

**Auth:** `refresh_tokens`

**Documents:** `documents` (with text extraction + MongoDB vector storage)

25 tables total, managed via sqlx migrations.

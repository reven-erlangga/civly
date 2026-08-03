# Architecture Overview

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | Rust + Rocket 0.5 | HTTP API server |
| **GraphQL** | async-graphql 7 | GraphQL schema & resolvers |
| **ORM** | sea-orm 1.1 + sqlx 0.8 | Database access (SeaORM for feature queries, sqlx for migrations & pagination) |
| **Database** | PostgreSQL 17 | Primary data store |
| **Cache** | Redis 8 | Caching, idempotency keys, session data |
| **Vector/AI** | MongoDB 8 | Chatbot documents, document chunks |
| **Image Hosting** | ImageKit | File upload CDN |
| **Auth** | JWT (jsonwebtoken) + device fingerprint | License-based authentication |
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
│   │   ├── features/             # Feature modules (19 features)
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
                              │ (SeaORM) │ │Cache │ │ Chatbot │
                              └──────────┘ └──────┘ └─────────┘
```

## Authentication & Authorization Flow

```
┌──────────────────────────────────────────────────────────────────┐
│                         Auth Chain                                │
│                                                                   │
│ 1. Admin creates license key  ──▶  POST /api/activation/license  │
│    (requires X-Api-Key header)                                    │
│                                                                   │
│ 2. User activates license     ──▶  tokenLicense(code, fp)        │
│    (binds device fingerprint, returns JWT + refresh token)        │
│                                                                   │
│ 3. Authenticated requests     ──▶  Authorization: Bearer <JWT>   │
│    + X-PC-Fingerprint header    ──▶  TokenGuard validates both    │
│                                                                   │
│ 4. Token refresh              ──▶  refreshLicenseToken(refresh)  │
│    (token rotation: old consumed, new issued)                     │
│                                                                   │
│ 5. Premium features           ──▶  Tier check in service layer   │
│    (Backup, AI Chatbot,       ──▶  Subscription = active license │
│     Online Sync, Cloud Upload)                                    │
└──────────────────────────────────────────────────────────────────┘
```

## Offline-First & License Gating

**Prinsip inti:** aplikasi desktop **selalu bisa dipakai tanpa internet dan tanpa aktivasi**. Fitur dasar (local CRUD) berjalan penuh; hanya fitur premium yang di-lock sampai perangkat teraktivasi (Subscription). Server URL bersifat **opsional** — tidak pernah memblokir penggunaan aplikasi.

### Tanpa Aktivasi (Basic / Unlicensed)
| Fitur | Status |
|---|---|
| Company / Project / Procurement CRUD | ✅ Local only |
| Documents, Events, Sticky Notes | ✅ Local only |
| AI Chatbot | 🔒 LockOverlay |
| Backup & Restore | 🔒 LockOverlay |
| Online sync | 🔒 Blokir |

### Konfigurasi Server (Opsional, Non-Blocking)
- Server URL **tidak wajib diisi** saat pertama kali aplikasi dibuka.
- Aplikasi tetap dapat digunakan **offline** tanpa URL server; fitur online (sync, aktivasi, AI, backup) otomatis tidak aktif.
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


## Feature Modules (19)

| Module | Queries | Mutations | Auth |
|--------|---------|-----------|------|
| **Company** | `companies`, `company`, `companies_search` | `create_company`, `update_company`, `delete_company` | TokenGuard |
| **Banner** | `banners`, `banner`, `active_banners` | `create_banner`, `update_banner`, `delete_banner`, `toggle_banner_active`, `mark_banner_viewed` | Mixed |
| **Ticket** | `list_tickets`, `ticket` | `create_ticket`, `update_ticket`, `delete_ticket`, `sync_ticket_attachments` | TokenGuard |
| **Event** | `events`, `events_by_ids` | `create_event` | TokenGuard |
| **Procurement** | `procurements`, `procurement_detail`, `officers`, `clients`, etc. | Full CRUD for procurements, documents, milestones, assets | TokenGuard |
| **Document** | `documents_by_ids` | `create_document` | TokenGuard |
| **Project** | `projects`, `project`, `project_documents`, `shared_project_document` | Full CRUD | TokenGuard |
| **Activity** | `activities`, `activities_by_procurement`, `all_activities` | (logged automatically) | TokenGuard |
| **Search** | `smart_search` | — | TokenGuard |
| **StickyNote** | `list_all_sticky_notes`, `list_sticky_notes` | CRUD | Mixed |
| **Upload** | `upload_auth` | `compress_pdf`, `upload_file` | TokenGuard (upload only) |
| **Chatbot** | `chat_history`, `documents` | `save_document`, `chat` | TokenGuard |
| **Backup** | `backups` | `trigger_backup`, `restore_backup` | TokenGuard |
| **Activation** | `license_keys`, `license_detail` | `generate_license_key`, `revoke_license_key`, `unbind_license_key`, `activate_license`, `heartbeat_license` | Mixed |
| **Auth/Token** | — | `token_license`, `refresh_license_token` | Public |
| **Sync** | — | `sync_online` | TokenGuard |
| **Logs** | `logs` | — | Public |
| **Metrics** | `metrics` | — | Public |

## Database Schema Overview

**Core tables:** `companies`, `contacts`, `identifiers`, `officers`, `assets`

**Procurement:** `procurements`, `procurement_documents`, `procurement_milestones`, `procurement_assets`, `clients`, `client_types`, `procurement_types`, `procurement_forms`

**Support:** `tickets`, `ticket_number_seq`, `events`, `banners`, `banner_views`, `sticky_notes`, `activities`

**Auth:** `license_keys`, `refresh_tokens`, `admin_users`

**Documents:** `documents` (with text extraction + MongoDB vector storage)

25 tables total, managed via sqlx migrations.

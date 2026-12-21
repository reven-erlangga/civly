# Civly — Agent Rules & Project Knowledge

> Project **Asset Management** ("Civly"): multi-tenant desktop app + backend.
> Repo = monorepo: `app/` (Rust backend) + `desktop/` (Tauri 2 + Svelte 5) + `docs/` (VitePress).

---

## 🚨 Golden Rules (DO NOT BREAK)

1. **DO NOT change UI/layout without being asked.** Only do what is explicitly requested. When in doubt, ask first.
2. **DO NOT work on features that weren't requested.** YAGNI. Stay focused on the given task.
3. **DO NOT rewrite files from scratch.** Edit minimally. Never rewrite a file that already exists.
4. **DO NOT create anything unprompted or restore previously removed items.** Manual/external changes may have intentionally occurred outside the AI context. Always respect deletions and do not assume missing code was removed by mistake.

## Implementation Plan

### Required before:
- Adding new features
- Architecture changes
- Database / sync flow changes
- API changes (backend or frontend)

### Plan must include:
- Goal
- Files to change
- Flow (mermaid if needed)
- Risks
- **User confirmation before coding starts**

## Communication

### When in doubt, ASK!
- Not sure about a requirement? Ask.
- Want to change existing code? Ask first.
- Multiple options available? Ask which one to pick.

### Response format
- Short, concise, clear
- Bullet points, not long paragraphs
- Code in backticks
- File paths in backticks

---

# Project Architecture

## Tech Stack

### Backend (`app/`) — Rust
- **Framework:** Rocket 0.5.1 (`app/src/main.rs`)
- **GraphQL:** async-graphql 7.0.17 (QueryRoot / MutationRoot / SubscriptionRoot di `app/src/graphql.rs`)
- **DB:** PostgreSQL via **sqlx** (pool) + **SeaORM** (`db`), embedded sqlx migrations
- **Cache:** Redis (`redis` + `services::redis::CacheClient`)
- **NoSQL:** MongoDB (`mongo_client`) — dipakai document storage / metadata
- **Auth:** JWT (`jsonwebtoken`), refresh token (hash di DB), device fingerprint headers
- **Storage:** ImageKit (upload/transform), REST `/api/upload`
- **Preview/stub:** `app/scratch/` berisi source async-graphql. `app/vendor/`, `bootstrap/`, `public/`, `storage/`, `node_modules/` adalah sisa Laravel — **bukan** bagian aktif.

### Desktop (`desktop/`) — Tauri 2 + Svelte 5
- **UI:** Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`, `$bindable`)
- **Bundler:** Vite 6 (port 1420, strictPort), **CSS:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **GraphQL client:** Apollo Client (`@apollo/client`) — in-memory cache
- **Desktop shell:** Tauri 2 (`desktop/src-tauri/`), SQLite lokal via `rusqlite`
- **Plugins:** notification, opener, deep-link (`civly://`), single-instance
- **Validation:** Zod; **Icons:** Lucide Svelte
- **Utils:** tesseract.js (OCR), xlsx (Excel), @tauri-apps/plugin-updater

---

## Folder Map

### Backend (`app/src/`)
```
main.rs          — AppState, build_rocket, mount routes, create_app_state
graphql.rs       — QueryRoot/MutationRoot/SubscriptionRoot (merged), /graphql handler + WS + playground
cors.rs          — CORS fairing + cors_preflight
idempotency.rs   — IdempotencyKey header extractor (sync)
pagination.rs    — paginate_query helper (Paginable trait)
entity/          — SeaORM entities (company, procurement, asset, event, ...)
features/<name>/ — per-feature:
    mod.rs       — GraphQL Query/Mutation resolvers
    service.rs   — business logic + DB
    types.rs     — structs/enums/GraphQL objects
    controller.rs|rest.rs — REST routes (upload)
    auth.rs|middleware.rs — guards / header extractors
    tests.rs     — unit + feature tests
repository/      — repo layer (company, officer, procurement)
services/        — shared: redis, query/sort, repository/sort, sanitize, upload_validator, imagekit
```

### Desktop (`desktop/src/`)
```
routes/                  — SvelteKit page routes (/assets, /companies, /projects, /events, ...)
features/<domain>/<feature>/   — feature slices (see below)
lib/                     — shared components (atoms/molecules/organisms), stores, layouts, hooks, utils, styles
lib/guidelines/          — design tokens (colors, spacing, layout, typography, buttons, zIndex)
shared/                  — graphql/apollo-client, utils/sync (offline-first engine)
```

### Desktop feature slices (domain → features)
```
analytics/            — activity-log, backup-restore, computer-spec, report
content/              — banner, doc-viewer, sticky-note
core/                 — activity-indicator, context-menu, quick-create, splash-screen, theme
management/           — company, procurement, project
operations/           — event
search/               — global search
settings/             — preferences, trash
```

### Per-feature pattern (frontend)
Features are organized **by action** (no `components/` or `pages/` folders):
```
<feature>/shared/        — used across actions: types, parts, schemas, cross-action services/stores
<feature>/<action>/      — one folder per action (read/create/edit/remove, or per function:
                           query/, backup/, restore/, run/, apply/, update/, show/)
    types/*.type.ts      — TypeScript interfaces
    graphql/*.graphql.ts — GraphQL queries & mutations for this action
    parts/*.svelte       — UI parts (was `components/`)
    services/*.service.ts — API calls (Apollo + REST + local)
    stores/*.store.ts    — state management
    schemas/*.schema.ts  — Zod validation (form actions)
    Index.svelte         — this action's page/entry (was `pages/`)
```
- Shared create/edit form modals live once in `desktop/src/lib/components/molecules/<Feature>Modal.svelte`;
  `create/Index.svelte` and `edit/Index.svelte` mount them with `mode="create"/"edit"`.
- Form stores shared by create+edit live in `desktop/src/shared/stores/`.
- Example: `features/management/company/{shared, read, create, edit, remove}`.

---

# Backend Features

Queries/mutations didaftarkan (merged) di `app/src/graphql.rs`.

| Feature | Module | Notes |
|---|---|---|
| **Company** | `features/company/` | Company CRUD (basic feature) |
| **Contact** | `features/contact/` | Contact CRUD + data censoring (`censor.rs`) |
| **Metrics** | `features/metrics/` | System metrics query |
| **Logs** | `features/logs/` | Audit/action logs (Redis-backed) |
| **Upload** | `features/upload/` | File upload to ImageKit, PDF compress, idempotent via `Idempotency-Key` |
| **Procurement** | `features/procurement/` | Procurement + documents/milestones/assets/officers, client_types, forms |
| **Search** | `features/search/` | Global smart search (companies/events) |
| **Identifier** | `features/identifier/` | National/employee identity field censoring |
| **Activity** | `features/activity/` | Activity log query |
| **Event** | `features/event/` | Event/calendar CRUD |
| **Document** | `features/document/` | Procurement documents |
| **Backup** | `features/backup/` | Backup trigger/restore + background worker (12h) |
| **Banner** | `features/banner/` | Banner CRUD, schedule, showOnce, subscription |
| **Sticky Note** | `features/sticky_note/` | Sticky note CRUD |
| **Project** | `features/project/` | Project & client management (multi-tenant) |

### Device fingerprint headers
Extracted per request into `PcFingerprint` (`app/src/middleware.rs`): `X-Machine-UUID`, `X-Motherboard-UUID`, `X-CPU-ID`, `X-System-UUID`, `X-Disk-Serial`, `X-MAC-Address` (joined `:` = fingerprint), plus `X-App-Version`, `X-IP`. Used for per-device scoping of functional features (sticky notes, banner view tracking) — **not** tied to auth or licensing.

---

# Desktop Features (routes)

| Route | Feature |
|---|---|
| `/` | Dashboard |
| `/assets`, `/companies` | Company/asset management |
| `/maintenance` | Maintenance |
| `/events` | Event calendar |
| `/notes` | Sticky notes |
| `/files` | Files/doc-viewer |
| `/projects` | Project & client management |
| `/backup` | Backup & restore |
| `/trash` | Trash |
| `/settings` | Settings / preferences |
| `/reports` | Reports / system stats |
| `/logs` | Audit logs |

---

# Core Patterns

## Offline-first Sync
```mermaid
flowchart LR
    A[User Action] --> B[Save to Tauri SQLite (local queue)]
    B --> C{Online?}
    C -->|Yes| D[Sync to Backend via GraphQL]
    C -->|No| E[Queue in Sync Queue]
    E --> F{Back online?}
    F -->|Yes| D
```
**Key file:** `desktop/src/shared/utils/sync/queue.util.ts`
- `syncMutation()` — save local + sync backend + handle TOKEN_EXPIRED refresh
- `enqueueAndSync()` — queue offline + process when online
- `processSyncQueue()` — drain local queue, use idempotency keys
- `registerSyncMutation()` / `lookupSyncMutation()` (`registry.util.ts`) — map `entity:action` → mutation
- `getDeviceHeaders()` (`fingerprint.util.ts`) — device fingerprint + auth
- `startSyncListener()` — auto-process on `online` event

Sync uses an **idempotency key** header (`Idempotency-Key`) so retries don't duplicate. `app/src/idempotency.rs` extracts it.

## License Gating
```mermaid
flowchart TD
    A[User Action] --> B[Save to Local DB]
    B --> C{tier == subscription && online?}
    C -->|No| D[Local only]
    C -->|Yes| E[Sync to Backend]
```
- **Basic tier:** local-only. All features (calendar/event, backup, documents, etc.) are fully usable locally.
- **Subscription tier:** local + online sync. **Online sync is the ONLY subscription benefit** — every feature is otherwise identical between tiers.
- Tier is stored client-side (`localStorage: pref_license_tier`) and checked **only in the frontend gate** (`desktop/src/shared/utils/sync/gate.util.ts`). The backend has no license/activation concept and does not check tiers.

| Feature | UNLICENSED | LICENSED |
|---|---|---|
| Company/Project CRUD | ✅ local only | ✅ local + sync |
| Documents, Events, Calendar | ✅ local only | ✅ local + sync |
| Backup & Restore | ✅ local only | ✅ local + sync |
| Online sync | 🔒 blocked | ✅ full |

UI state (serverUrl): `desktop/src/lib/stores/ui/ui.svelte.ts`.

## Wizard Form → Modal
Create/update MUST use `Modal` + `WizardStep` components, **never** a separate page. Follow the Company feature (`desktop/src/features/management/company/`) as reference.

---

# Coding Guidelines

### Backend (Rust)
- There is NO license/activation/tier concept in the backend — tier gating happens client-side in `desktop/src/shared/utils/sync/gate.util.ts`. Do NOT add tier checks to backend resolvers.
- **DO NOT** add `TokenGuard`/`AdminUser` guard to Company, Project, or basic feature queries/mutations.
- Enums MUST have `#[graphql(name = "PascalCase")]`.
- REST endpoint `/api/upload` — NO auth guard.
- CORS: `.attach(cors::CORS)` + `cors_preflight` route + `pub mod cors;`.
- GraphQL resolvers in `features/<name>/mod.rs`, logic in `service.rs`, types in `types.rs`.
- Register new query/mutation in `app/src/graphql.rs` (MergedObject).

### Frontend (Svelte 5)
- Create/update via `Modal` + `WizardStep`, NOT a separate page.
- All CRUD is offline-first: save locally first, sync via `syncMutation`/`enqueueAndSync`.
- Zod validation in `schemas/*.schema.ts`.
- GraphQL queries in `graphql/*.graphql.ts`.
- Service layer in `services/*.service.ts`.
- Store in `stores/*.store.ts`.
- Follow the Company feature pattern.

### Upload File
- Offline: save locally first.
- Online: upload via REST `/api/upload` + save metadata (available to all tiers).
- Delete via GraphQL `deleteProcurementDocument` mutation.

### Performance / Low-Spec Guardrails
- Effective perf tier is decided in Rust (`HardwareProfile`: CPU cores + RAM) and injected as `window.__CIVLY_HARDWARE__`; `perf.ts` reads it before paint. Persisted `pref_perf_tier` (`auto|low|medium|high`) overrides it; GPU flags change on next restart.
- Dynamic WebView2 args live in Rust `services/system_info/profile.rs`; when passing `additional_browser_args` always keep wry defaults (`--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection`). `CIVLY_GPU_FLAGS=0|1` is the diagnostic override.
- Keep large data in Rust/SQLite: boot uses `get_preferences_by_prefix("pref_")`; document/event search uses `local_content_search`; uploaded docs store bytes in app-data attachments and only metadata (`storagePath`) in preferences.
- Keep non-critical global overlays/listeners lazy/deferred; keep heavy features route-lazy; run `vite build && node scripts/check-bundle-budget.mjs` (total + per-chunk + CSS budgets).
- Heavy Rust I/O (backup 7z, attachments, downloads, print) must run via `spawn_blocking`/async commands; list queries stay paginated.

### Testing
- Backend: unit tests in `features/<name>/tests.rs` (run with `cargo test` in `app/`).
- Frontend: Vitest colocated `*.test.ts` / `__tests__/` (run `pnpm test` in `desktop/`).
- Tests are co-located next to code; match existing test style.

---

## Read These Files First
- `AGENTS.md` — rules & project knowledge (this file)
- `CLAUDE.md` — tech-stack overview
- `app/src/graphql.rs` — registered queries/mutations
- `app/src/main.rs` — route mounting & attachment
- `app/src/features/mod.rs` — feature modules
- `desktop/src/shared/utils/sync/queue.util.ts` — sync engine
- `desktop/src/features/management/company/` — correct frontend implementation reference
- `desktop/src/lib/stores/ui/ui.svelte.ts` — UI state (serverUrl, layout, permissions)

## Docs
- `docs/` — VitePress site (guide/, reference/, developer/, id/ Indonesian mirror).
- `desktop/features/*.md` — feature requirement docs (Bahasa Indonesia).
- `app/planning.md` — phased implementation notes (activation, banner, ticket, procurement, backup).

# Civly — Project Knowledge

## Tech Stack

### Backend (`app/`)
- **Language:** Rust (edition 2021)
- **Framework:** Rocket 0.5.1
- **GraphQL:** async-graphql 7.0.17
- **Database:** PostgreSQL (sqlx 0.8), Redis (redis 0.27)
- **ORM:** sqlx (query_as, query_scalar, FromRow, Type)
- **Auth:** JWT (jsonwebtoken 9), HMAC-SHA1, device fingerprint
- **Storage:** ImageKit (upload, transform, delete)
- **Migration:** sqlx migrate (embedded in main.rs)

### Desktop (`desktop/`)
- **Framework:** Svelte 5 (runes: $state, $derived, $effect, $props, $bindable)
- **Bundler:** Vite 6
- **CSS:** Tailwind CSS v4 (via @tailwindcss/vite plugin)
- **Desktop:** Tauri 2
- **GraphQL Client:** Apollo Client (@apollo/client)
- **Icons:** Lucide Svelte (@lucide/svelte)
- **Validation:** Zod
- **Database (Tauri):** SQLite via Tauri commands

## Architecture

### Feature layer structure (frontend)
```
types/*.type.ts        — TypeScript interfaces
graphql/*.graphql.ts   — GraphQL queries & mutations
services/*.service.ts  — API calls (Apollo + REST)
stores/*.store.ts      — Svelte stores (state management)
schemas/*.schema.ts    — Zod validation schemas
components/*.svelte    — UI components (modals, forms)
pages/*.svelte         — Full page views
```

### Feature layer structure (backend)
```
types.rs     — Structs, enums, GraphQL Object/InputObject
service.rs   — Business logic + DB queries
mod.rs       — GraphQL Query/Mutation resolvers
auth.rs      — Auth guards (if needed)
```

### Data flow
```mermaid
flowchart LR
    A[Svelte Component] --> B[Service/Repository]
    B --> C{Apollo Client}
    B --> D{REST fetch}
    C --> E[GraphQL /graphql]
    D --> F[REST /api/upload]
    E --> G[Backend Rocket]
    F --> G
    G --> H[PostgreSQL]
    G --> I[ImageKit]
    G --> J[Redis]
```

### License gating
```mermaid
flowchart TD
    A[User Action] --> B{isLicensed?}
    B -->|No| C[Save to Local DB]
    B -->|Yes| D[Save to Local DB]
    D --> E[Sync to Backend]
    C --> F{Locked Feature?}
    F -->|Yes| G[Show LockOverlay]
    F -->|No| H[Proceed Normally]
```

| Feature | UNLICENSED | LICENSED |
|---|---|---|
| Company CRUD | ✅ local only | ✅ local + sync |
| Project CRUD | ✅ local only | ✅ local + sync |
| Documents, Tasks, Events | ✅ local only | ✅ local + sync |
| AI Chatbot | 🔒 lock overlay | ✅ full access |
| Notifications | 🔒 lock overlay | ✅ full access |
| Premium Events | 🔒 lock overlay | ✅ full access |
| Backup & Restore | 🔒 lock overlay | ✅ full access |

## Design Patterns

### Wizard Form → Modal
Create/update MUST use the atomic `Modal` component + `WizardStep`. NEVER use a separate page for forms.

### Company Pattern (reference implementation)
Company feature is the reference for correct implementation:
- `types/company.type.ts`
- `graphql/*.graphql.ts`
- `services/*.service.ts`
- `stores/*.store.ts`
- `pages/*.svelte`
- Form via modal (`CompanyModalPage.svelte`, `CompanyDetailModalPage.svelte`)

### Sync (Offline-first)
```mermaid
flowchart LR
    A[User Action] --> B[Save to Tauri SQLite]
    B --> C{Online?}
    C -->|Yes| D[Sync to Backend via GraphQL]
    C -->|No| E[Queue in Sync Queue]
    E --> F{Back online?}
    F -->|Yes| D
```

**Key file:** `desktop/src/shared/utils/sync.util.ts`
- `syncMutation()` — save local + sync backend
- `enqueueAndSync()` — queue offline + process when online
- `processSyncQueue()` — process the queue
- `getDeviceHeaders()` — get device fingerprint + auth token

### Upload Document Flow
```mermaid
flowchart LR
    A[Desktop] -->|multipart POST| B[REST /api/upload]
    B --> C[Upload to ImageKit]
    C --> D[Save to assets + procurement_documents]
    D --> E[Return metadata]
    A --> F[Save locally via sync]
```

### GraphQL Enum Naming
Every enum variant MUST have explicit `#[graphql(name = "PascalCase")]`:
```rust
pub enum ProcurementPriority {
    #[graphql(name = "Low")]
    Low,
    #[graphql(name = "Medium")]
    Medium,
    #[graphql(name = "High")]
    High,
}
```

## LockOverlay
Component: `desktop/src/lib/components/atoms/LockOverlay.svelte`
Props: `feature?: string`
Transparent overlay `rgba(0,0,0,0.15)` + `backdrop-filter: blur(2px)`.

## Important Files
- `app/src/graphql.rs` — registered queries/mutations
- `app/src/main.rs` — route mounting & attachment
- `app/src/cors.rs` — CORS fairing + OPTIONS handler
- `desktop/src/shared/utils/sync.util.ts` — sync engine
- `desktop/src/lib/stores/ui.svelte.ts` — UI state (isActivated, serverUrl)

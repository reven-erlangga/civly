# Auto-Updater & Release Management

The Auto-Updater feature lets the Civly desktop app check for, download, and install new releases automatically. Releases are stored in the backend and served to the Tauri client through a dedicated update endpoint. This guide focuses on the **Rust/Tauri** implementation (the project no longer uses a Laravel backend).

## How It Works

```mermaid
flowchart LR
    subgraph Admin
        A[createRelease via GraphQL] --> B[(releases table)]
    end
    subgraph Desktop
        C[UpdateChecker] --> D[tauri-plugin-updater]
        D --> E[GET /api/update/target/version]
    end
    B --> E
    E -->|200 + JSON| D
    E -->|204| D
```

1. An admin publishes a release (version, platform target, download URL, minisign signature) via the GraphQL mutation `createRelease`.
2. The desktop app calls `check()` from `@tauri-apps/plugin-updater`.
3. The updater hits the backend endpoint `GET /api/update/{target}/{current_version}`.
4. If a newer active release exists, the backend returns `200` with a JSON manifest; otherwise `204 No Content`.
5. When an update is available, the app shows a banner and a modal; the user can download & install, and the app relaunches.

## Backend (Rust)

### Database

`releases` table:

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | PK |
| `version` | text | e.g. `1.0.1` |
| `notes` | text | changelog |
| `platform` | text | target triple, e.g. `darwin-aarch64`, `windows-x86_64` |
| `url` | text | installer download URL (GitHub Release asset, etc.) |
| `signature` | text | minisign `.sig` content |
| `is_active` | boolean | only active releases are served |
| `created_at` / `updated_at` | timestamptz | |

### Module

| File | Role |
|------|------|
| `src/features/updater/types.rs` | `Release`, `CreateReleaseInput`, `UpdatePayload` |
| `src/features/updater/service.rs` | CRUD, `compare_versions`, `latest_for_platform`, `build_update_payload` |
| `src/features/updater/rest.rs` | `GET /api/update/<target>/<current_version>` |
| `src/features/updater/mod.rs` | GraphQL resolvers |

### GraphQL

- `releases` (query) — list all releases
- `createRelease(input)` (mutation, `TokenGuard`) — publish a release
- `deleteRelease(id)` (mutation, `TokenGuard`) — remove a release

### Update Endpoint

`GET /api/update/{target}/{current_version}`

- `target` = Tauri target triple (`darwin-aarch64`, `windows-x86_64`, ...)
- Returns `200` with JSON when a newer active release exists:

```json
{
  "version": "1.1.0",
  "notes": "Bug fixes",
  "pub_date": "2026-08-02T00:00:00Z",
  "platforms": {
    "darwin-aarch64": {
      "url": "https://github.com/user/repo/releases/download/v1.1.0/app.dmg",
      "signature": "dW50cnVzdGVkIGNvbW1lbnQ6..."
    }
  }
}
```

- Returns `204 No Content` when the client is already up to date.

> **Version comparison**: dotted parts are compared numerically (`1.10.0` > `1.9.0`). Only releases strictly newer than the current version are served.

## Desktop (Tauri 2 + Svelte 5)

### Setup

`tauri-plugin-updater` is registered in `src-tauri/src/lib.rs` and enabled in `capabilities/default.json` (`updater:default`). The endpoint and public key live in `tauri.conf.json`:

```json
"updater": {
  "pubkey": "YOUR_MINISIGN_PUBKEY",
  "endpoints": [
    "https://your-backend-host/api/update/{{target}}/{{current_version}}"
  ]
}
```

`@tauri-apps/plugin-updater` is installed as an npm dependency.

### Feature slice

| File | Role |
|------|------|
| `stores/updater.stores.ts` | Store: `checkForUpdates`, `downloadAndInstall`, status state machine |
| `components/UpdateChecker.svelte` | Navbar badge + modal for available / downloading / installing states |

The `UpdateChecker` component auto-checks on app launch, shows a "Update available" badge when a new version is found, and opens a modal to download & install. Progress is shown during download, and the app relaunches after install.

## GitHub Release Workflow

Because `url` is free-form, you can point it at a **GitHub Release** asset:

1. Tag a release and upload the bundled installer (e.g. `.dmg`, `.app.tar.gz`, `.msi`, `.exe`) plus its `.sig` file.
2. In the backend, call `createRelease` with:
   - `url` = `https://github.com/<user>/<repo>/releases/download/v1.1.0/<asset>`
   - `signature` = contents of the matching `.sig`
   - `platform` = the target triple (e.g. `darwin-aarch64`)
3. The desktop app will detect and offer the update.

## Testing

- Backend: `cargo test --bin civly_backend features::updater` (version compare + CRUD + latest selection).
- Desktop: `npx vitest run src/features/core/updater` (store transitions with a mocked updater).

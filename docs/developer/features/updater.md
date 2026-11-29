# Auto-Updater & Release Management — Internals

The desktop app checks for, downloads, and installs new releases automatically. Releases are stored in the backend `releases` table and served to the Tauri client through a dedicated update endpoint; the client side is `tauri-plugin-updater`.

> Audience: developers. For end-user instructions see [Auto-Updater](/guide/features/auto_updater) and [Desktop Updater](/guide/features/desktop_updater).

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
2. The desktop app calls `check()` from `@tauri-apps/plugin-updater` — from the app menu (**File → Check for Updates…** / **Help → Check for Updates…** on macOS), from **Preferences → Updates** (card showing the client version plus a check button), or automatically on launch.
3. The updater hits the backend endpoint `GET /api/update/{target}/{current_version}`.
4. If a newer active release exists, the backend returns `200` with a JSON manifest; otherwise `204 No Content`.
5. When an update is available, the app shows a banner/badge and a modal (version number + **Download & Install**); progress is shown while downloading, then the app relaunches with the new version.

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
| `src/features/updater/tests.rs` | Version compare + CRUD + latest-selection tests |

### GraphQL

- `releases` (query) — list all releases, newest first (`ORDER BY created_at DESC`)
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

The endpoint has no auth guard — the updater protocol relies on the minisign signature, not on the caller's identity.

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

For development the endpoint points at `http://127.0.0.1:8080/api/update/...`; replace it with the real backend host for production.

### Feature slice

| File | Role |
|------|------|
| `desktop/src/features/core/updater/stores/updater.stores.ts` | Store: `checkForUpdates`, `downloadAndInstall`, status state machine |
| `desktop/src/features/core/updater/stores/updater.stores.test.ts` | Store transition tests with a mocked updater |
| `desktop/src/features/core/updater/Index.svelte` (UpdateChecker) | Navbar badge + modal for available / downloading / installing states |

The `UpdateChecker` component auto-checks on app launch, shows a "Update available" badge when a new version is found, and opens a modal to download & install. Progress is shown during download, and the app relaunches after install.

## Publishing a Release

1. **Build a signed app** (signing is required for macOS Gatekeeper to accept updates):

   ```bash
   # macOS (.app.tar.gz archive + .sig)
   TAURI_SIGNING_PRIVATE_KEY=... TAURI_SIGNING_PRIVATE_KEY_PASSWORD=... pnpm tauri build --bundles app
   ```

2. **Create the release on the backend** via the GraphQL `createRelease` mutation (version, notes, date, per-platform URL + minisign signature).
3. The version must be **higher** than the client version (numeric per-part comparison).

Because `url` is free-form, you can point it at a **GitHub Release** asset:

1. Tag a release and upload the bundled installer (e.g. `.dmg`, `.app.tar.gz`, `.msi`, `.exe`) plus its `.sig` file.
2. In the backend, call `createRelease` with:
   - `url` = `https://github.com/<user>/<repo>/releases/download/v1.1.0/<asset>`
   - `signature` = contents of the matching `.sig`
   - `platform` = the target triple (e.g. `darwin-aarch64`)
3. The desktop app will detect and offer the update.

> [!IMPORTANT]
> - The minisign private key (`src-tauri/updater-keys/civly-updater.key`, password: `<your-key-password>`) signs update packages — never commit the private key.
> - The update endpoint in `tauri.conf.json` points to `http://127.0.0.1:8080/api/update/...` for development; replace it with your real backend host for production.

## Configuring `tauri.conf.json` from environment variables

`tauri.conf.json` is static JSON and has **no built-in `${ENV}` substitution**. To inject values (e.g. the updater `pubkey` or `endpoints`) at build time, choose one of:

1. **`--config` CLI flag** — build with an env-generated JSON file:
   ```bash
   tauri build --config <(echo "{\"plugins\":{\"updater\":{\"pubkey\":\"$UPDATER_PUBKEY\"}}}")
   ```
   Config files are merged in order, so this overrides only the keys you set.

2. **`beforeBuildCommand`** — a small Node/shell script writes a temporary config fragment before Tauri builds:
   ```json
   "beforeBuildCommand": "node scripts/inject-updater-config.mjs"
   ```
   The script reads `process.env.UPDATER_PUBKEY` / `UPDATER_ENDPOINT` and emits an extra `--config` fragment (or patches the file).

3. **Read env at runtime in Rust** — instead of config, set the updater endpoint/pubkey in `lib.rs` from an env var at startup. Good when the value should be dynamic per install rather than baked at build time.

> **Recommendation for GitHub Release workflow:** option 1 or 2, keeping the real host/pubkey out of source control (use a `.env` + CI secret).

## Testing

- Backend: `cargo test --bin civly_backend features::updater` (version compare + CRUD + latest selection).
- Desktop: `npx vitest run src/features/core/updater` (store transitions with a mocked updater).

## Related

- [Security architecture](/developer/features/security)
- [Auto-Updater reference](/reference/features/auto_updater)

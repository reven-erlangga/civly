# Desktop Updater (Client)

The desktop app supports **automatic updates** (via `tauri-plugin-updater`) with a version manifest served by the Civly backend.

## Checking for Updates

- **App menu** (macOS): **File → Check for Updates…** or **Help → Check for Updates…**.
- **Preferences → Updates**: card shows the client version and a check button.

## Flow

1. Click **Check for Updates** — the app queries `GET /api/update/{target}/{current_version}` on the backend server.
2. If a new version exists, the dialog shows the version number and a **Download & Install** button.
3. After the download finishes, the app **restarts** with the new version.

## Releasing a New Build (for maintainers)

1. **Build a signed app** (signing is required for macOS Gatekeeper to accept updates):
   ```bash
   # macOS (.app.tar.gz archive + .sig)
   TAURI_SIGNING_PRIVATE_KEY=... TAURI_SIGNING_PRIVATE_KEY_PASSWORD=... pnpm tauri build --bundles app
   ```
2. **Create a release on the backend** via the GraphQL `createRelease` mutation (version, notes, date, per-platform URL + minisign signature).
3. The version must be **higher** than the client version (numeric per-part comparison).

> [!IMPORTANT]
> - The minisign private key (`src-tauri/updater-keys/civly-updater.key`, password: `civly-dev-key`) signs update packages — never commit the private key.
> - The update endpoint in `tauri.conf.json` points to `http://127.0.0.1:8080/api/update/...` for development; replace it with your real backend host for production.

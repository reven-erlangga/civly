# Civly

**Civly** is a multi-tenant asset and procurement management platform consisting of a Rust backend, a Tauri desktop application, and a VitePress documentation site.

The desktop application is **offline-first**: core company, procurement, document, event, and note workflows work locally with SQLite, and optional backend synchronization can be enabled when a Civly server is configured.

## Repository Structure

```text
civly/
├── app/       # Rust backend (Rocket + GraphQL + PostgreSQL/Redis/MongoDB)
├── desktop/   # Tauri 2 + Svelte 5 desktop application
├── docs/      # VitePress documentation site (English and Indonesian)
└── plans/     # Planning notes
```

## Applications

### Desktop App

The desktop app manages companies/contractors, procurements, documents, events, sticky notes, backups, logs, and system statistics.

Key characteristics:

- Tauri 2 + Svelte 5 + SvelteKit
- Local SQLite storage and offline-first workflows
- Optional backend sync via GraphQL
- Document previews for PDF, text, images, and spreadsheets
- Local `.7z` backup and restore
- Signed auto-updates with separate beta and stable channels
- Performance-aware runtime for low-spec PCs

See [`desktop/README.md`](desktop/README.md) for installation, system requirements, features, and development commands.

### Backend

The backend under `app/` is a Rust service built with Rocket and async-graphql. It provides GraphQL APIs for companies, procurements, documents, events, banners, sticky notes, backup, search, metrics, and related features.

### Documentation Site

The VitePress site under `docs/` contains user and developer guides, including an Indonesian mirror.

## Quick Start

### Desktop (recommended entry point)

```bash
cd desktop
pnpm install
pnpm tauri dev
```

To build a production desktop installer:

```bash
cd desktop
pnpm build
pnpm tauri build
```

See [`desktop/RELEASING.md`](desktop/RELEASING.md) for versioning, signing, beta/stable channels, and the release process.

### Documentation site

```bash
cd docs
pnpm install
pnpm dev
```

## System Requirements

### Desktop app — minimum

| Component | Minimum |
| --- | --- |
| Operating system | Windows 10/11 (64-bit) |
| Processor | Dual-core 64-bit CPU, 2.0 GHz or faster |
| Memory | 4 GB RAM |
| Storage | 500 MB free space, plus space for documents/backups |
| Runtime | Microsoft Edge WebView2 Runtime |

### Desktop app — recommended

| Component | Recommended |
| --- | --- |
| Operating system | Windows 11 (64-bit) |
| Processor | Quad-core CPU, 3.0 GHz or faster |
| Memory | 8 GB RAM or more |
| Storage | SSD with at least 2 GB free space |
| Display | 1366 × 768 or higher |

See [`desktop/README.md`](desktop/README.md#system-requirements) for full minimum/recommended hardware and development requirements.

## Releases and Auto-Update

Desktop releases are published to GitHub Releases and served to clients through signed Tauri updater manifests:

- **Beta:** `https://reven-erlangga.github.io/civly/beta/latest.json`
- **Stable:** `https://reven-erlangga.github.io/civly/stable/latest.json`

Release versions follow Semantic Versioning, for example `0.2.0-beta.1` for a beta and `0.2.0` for stable. Each tagged release gets generated English release notes grouped by feature, performance, and fix changes.

## Development

| Area | Commands |
| --- | --- |
| Desktop frontend | `cd desktop && pnpm dev` |
| Desktop app | `cd desktop && pnpm tauri dev` |
| Desktop tests | `cd desktop && pnpm test` and `pnpm test:e2e:spec` |
| Desktop Rust tests | `cd desktop/src-tauri && cargo test` |
| Backend tests | `cd app && cargo test` |
| Documentation | `cd docs && pnpm dev` |

For agent/contributor rules and detailed architecture notes, see [`AGENTS.md`](AGENTS.md) and [`CLAUDE.md`](CLAUDE.md).

## License

MIT — see `desktop/package.json` for the desktop package license declaration.

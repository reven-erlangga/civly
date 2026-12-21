# Civly Desktop

**Civly Management** is a cross-platform desktop application for managing companies, procurements, documents, events, sticky notes, backups, and operational records.

The desktop app is built with **Tauri 2**, **Svelte 5**, **SvelteKit**, and a local **SQLite** database. It is designed as an **offline-first** application: core workflows work locally without a backend server, and online synchronization can be enabled later when a Civly backend is configured.

## Table of Contents

- [Features](#features)
- [System Requirements](#system-requirements)
  - [Minimum Hardware](#minimum-hardware)
  - [Recommended Hardware](#recommended-hardware)
  - [Development Requirements](#development-requirements)
- [Performance Modes](#performance-modes)
- [Getting Started](#getting-started)
- [Available Commands](#available-commands)
- [Local Data and Backups](#local-data-and-backups)
- [Project Structure](#project-structure)
- [Troubleshooting](#troubleshooting)

## Features

### Dashboard

- Operational overview with procurement and company summary statistics
- Quick access to recent/top companies and procurement status
- Fast local summary loading from SQLite

### Company Management

- Create, view, edit, and delete companies/contractors
- Company profiles with code, legal entity, industry, tax ID, founded year, and employee count
- Contact management (email, phone, fax)
- Address and location management
- Company detail view and search/filter

### Procurement Management

- Procurement list with search, status filters, pagination, and summary counts
- Multi-step create/edit wizard modals for procurement data
- Procurement detail view with status workflow (Draft, Active, Completed, Cancelled)
- Officers/pejabat pengadaan information
- Documents, milestones, assets, and related procurement records
- Context-menu actions for quick navigation and management

### Documents and Document Viewer

- Document explorer grouped by procurement/folder, including an **Others** folder for local uploads
- Local document upload with metadata stored separately from file bytes on desktop
- Document previews for PDF, TXT/Markdown, images, and spreadsheets
- PDF preview with comment sidebar/highlights workflow
- Download, print, and share document actions
- Legacy local documents stored as data URLs remain previewable

### Events and Calendar

- Event calendar with month, week, and day views
- Today/previous/next month navigation
- Procurement-related events mirrored into the calendar
- Event create/detail workflows from procurement records

### Sticky Notes

- Free-form sticky notes canvas
- Add, edit, recolor, move, and delete notes
- Delete-all action when notes exist

### Backup, Restore, and Trash

- Local backup creation as Civly `.7z` archives in Downloads
- Backup history/list and restore from a Civly backup file
- Safety backup before restore
- Server snapshot controls when a backend is configured
- Recycle bin/trash with restore/permanent-delete workflow and 30-day retention messaging

### Logs, Reports, and Computer Information

- Activity logs for user/system actions and document/procurement changes
- System statistics page with server latency test and chart
- Connection security and network status diagnostics
- Bandwidth diagnostic status (honest “not tested” state when no measurement exists)
- Computer/client specification details (computer name, OS, CPU cores, client version, last sync)

### Search and Navigation

- Tabbed workspace with multiple open pages/tabs
- Sidebar navigation with responsive collapse on narrow windows
- Global quick search (`Ctrl/Cmd + K`) across navigation, companies, procurements, documents, and events
- Quick Actions menu for common tasks
- Deep-link support (`civly://`) for opening app pages from external links

### Preferences and Personalization

- Server URL configuration with validation and reset
- Language selection (English/Indonesian)
- Font size and page layout options
- Dark/light theme with animated theme toggle on capable hardware
- Notification and microphone permission management
- Protected-file PIN settings
- App update checker entry point

### Offline-First and Sync

- Core CRUD workflows work locally without a backend
- Local SQLite persistence for companies, procurements, notes, events, preferences, and sync queue
- Optional backend synchronization when a server is configured and the subscription tier is enabled
- Sync queue with idempotency keys and retry handling
- Graceful offline behavior with local validation and queued mutations

### Notifications and Desktop Integration

- Desktop notifications and notification panel
- Task reminder scheduling
- Native menu bar actions (check updates, toggle sidebar, reload)
- System tray integration
- Single-instance behavior

### Performance and Accessibility

- Automatic hardware-based performance tiers (Low/Medium/High)
- Performance Mode preference: Automatic, Eco, Balanced, or Full
- Dynamic WebView2 GPU flags based on device capability
- Reduced blur/transitions on low-spec devices
- Responsive layouts from wide desktop screens to narrow windows
- Accessible names for collapsed sidebar navigation buttons

## System Requirements

### Minimum Hardware

The application can run on basic office PCs with the settings automatically reduced for low-end hardware.

| Component | Minimum |
| --- | --- |
| Operating system | Windows 10 or Windows 11 (64-bit) |
| Processor | Dual-core 64-bit CPU, 2.0 GHz or faster |
| Memory (RAM) | 4 GB |
| Storage | 500 MB of free disk space for the application, plus additional space for documents and backups |
| Graphics | Integrated graphics supported by the operating system |
| Display | 1024 × 768 or higher |
| Runtime | Microsoft Edge WebView2 Runtime |

> On minimum-spec hardware, Civly automatically uses the **Low** performance tier: reduced visual effects, no expensive blur, and simpler transitions.

### Recommended Hardware

For smoother document handling, larger datasets, and faster startup:

| Component | Recommended |
| --- | --- |
| Operating system | Windows 11 (64-bit) |
| Processor | Quad-core CPU, 3.0 GHz or faster |
| Memory (RAM) | 8 GB or more |
| Storage | SSD with at least 2 GB of free space |
| Graphics | Integrated or discrete GPU with current drivers |
| Display | 1366 × 768 or higher |

Machines with **8 or more CPU cores and 8 GB or more RAM** are classified as **High** performance devices. On those machines, GPU rasterization and zero-copy rendering can be enabled dynamically to improve animation and scrolling smoothness.

### Development Requirements

Development requires additional tooling beyond the end-user requirements above:

| Tool | Minimum / Notes |
| --- | --- |
| Node.js | `>=22.18` (see `engines` in `package.json`) |
| pnpm | Latest stable version |
| Rust | Stable toolchain with Cargo |
| Tauri CLI | Installed through the project dependencies / `pnpm tauri` |
| Windows build tools | Microsoft Visual Studio Build Tools with **Desktop development with C++** |
| WebView2 | Microsoft Edge WebView2 Runtime (normally preinstalled on Windows 10/11) |

Recommended IDE setup:

- VS Code + Svelte extension
- Tauri extension (`tauri-apps.tauri-vscode`)
- Rust Analyzer (`rust-analyzer.rust-analyzer`)

## Performance Modes

Civly detects hardware capability at startup using CPU core count and total RAM.

| Mode | Typical Devices | Behavior |
| --- | --- | --- |
| **High** | 8+ cores and 8+ GB RAM | Full visual effects; dynamic GPU rasterization/zero-copy may be enabled |
| **Medium** | 4+ cores and 4+ GB RAM | Reduced blur and lighter transitions; default WebView2 GPU behavior |
| **Low / Eco** | Lower-spec PCs | No heavy blur/shadows, minimal animations, flat surfaces for best responsiveness |

You can override the detected mode in **Preferences → Performance Mode**:

- **Automatic** — follows the detected hardware tier
- **Eco** — forces the low tier
- **Balanced** — forces the medium tier
- **Full** — forces the high tier

Visual changes apply immediately. GPU acceleration settings are applied when the application restarts.

For troubleshooting graphics issues, the GPU flags can be forced with an environment variable:

```powershell
# PowerShell example
$env:CIVLY_GPU_FLAGS = "0"   # disable forced GPU rasterization/zero-copy
$env:CIVLY_GPU_FLAGS = "1"   # force-enable them
```

## Getting Started

### 1. Install dependencies

From the `desktop` directory:

```bash
pnpm install
```

### 2. Run the web frontend only

This starts the Vite/SvelteKit frontend. It is useful for UI development in a browser, but native desktop features require the Tauri shell.

```bash
pnpm dev
```

### 3. Run the desktop application

```bash
pnpm tauri dev
```

The Tauri command starts the frontend and launches the native desktop window.

### 4. Build for production

```bash
pnpm build
pnpm tauri build
```

For frontend bundle verification after a production build:

```bash
node scripts/check-bundle-budget.mjs
```

## Available Commands

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Vite frontend development server |
| `pnpm tauri dev` | Run the desktop app in development mode |
| `pnpm build` | Build the frontend for production |
| `pnpm tauri build` | Build the desktop application/installer |
| `pnpm test` | Run Vitest unit/feature tests |
| `pnpm test:e2e:spec` | Run Playwright end-to-end tests |
| `pnpm check` | Run Svelte/TypeScript checks |
| `pnpm tokens:sync` | Regenerate design tokens |

## Local Data and Backups

Civly stores local application data under the operating system's application-data directory, including:

- SQLite database (`civly.db`)
- Uploaded document attachments
- Preferences and local cache data

Local backups are created as Civly `.7z` archives in the user's **Downloads** folder. A backup may include the local database, attachments, and—when the optional backend snapshot is available—the server backup data.

> Keep backup archives in a safe location. They may contain sensitive company and procurement information.

## Project Structure

```text
desktop/
├── src/                    # Svelte 5 frontend
│   ├── features/           # Feature slices by domain/action
│   ├── lib/                # Shared UI, layouts, stores, guidelines, utilities
│   ├── routes/             # Thin SvelteKit route adapters
│   └── shared/             # Shared services and offline-first sync utilities
├── src-tauri/              # Tauri/Rust desktop shell
│   ├── src/
│   │   ├── commands/       # Thin Tauri command wrappers
│   │   ├── services/       # Business logic
│   │   ├── repositories/   # SQLite/local data access
│   │   ├── models/         # Shared data models
│   │   └── state/          # Application state
│   ├── capabilities/       # Tauri permissions
│   └── tauri.conf.json     # Desktop window/bundle configuration
├── tests/                  # Unit, feature, and end-to-end tests
└── scripts/                # Build and bundle-budget utilities
```

## Troubleshooting

### The app is slow on an older PC

- Open **Preferences → Performance Mode** and select **Eco**.
- Close unnecessary browser windows and background applications.
- Keep graphics drivers updated.
- Use an SSD when possible.
- Avoid opening very large documents or spreadsheets while many other applications are running.

### The window has black areas or rendering artifacts

This can occur with older graphics drivers. Restart the app with forced GPU flags disabled:

```powershell
$env:CIVLY_GPU_FLAGS = "0"
.\asset-management-app.exe
```

### A feature requires a backend server

Core local workflows are available offline. Some synchronization, server backup, trash, and online features require a configured Civly backend. Configure the server URL in **Preferences → Server Configuration** when online features are needed.

### WebView2 is missing

Install or repair the **Microsoft Edge WebView2 Runtime** for your operating system, then restart Civly.

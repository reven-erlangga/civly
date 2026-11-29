---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "Civly"
  text: "Asset Management Platform"
  tagline: "Offline-first desktop app for companies, procurement, documents, and backup"
  actions:
    - theme: brand
      text: User Guide
      link: /guide/
    - theme: alt
      text: Developer Docs
      link: /developer/

features:
  - title: Company & Asset Management
    details: Company records with locations, contacts, and identifiers, stored locally first and synced when a server is configured.
  - title: Procurement & Documents
    details: Procurement lifecycle with documents, milestones, assets, and officers, plus drag-and-drop upload and document preview.
  - title: Document Workspace
    details: Folder-based document area with PDF, image, Excel, and text preview, comments, highlights, and per-file locking.
  - title: Offline-First Sync
    details: Every feature works locally. Online sync is the only subscription benefit; the app never blocks on a server.
  - title: Backup & Restore
    details: Local snapshots you can trigger and restore from Preferences, with no backend required.
  - title: Desktop-Native
    details: Built with Tauri 2 + Svelte 5 + TailwindCSS 4, with auto-update, native menus, and deep links.
---

## See Civly in action

<video controls preload="metadata" playsinline style="width:100%;border-radius:12px;border:1px solid var(--vp-c-divider);background:#000">
  <source src="/assets/preview-app.mp4" type="video/mp4" />
  Your browser cannot play embedded video. <a href="/assets/preview-app.mp4">Download the video</a>.
</video>

## Choose a guide for your role

### I use the app

Step-by-step instructions, no technical jargon.

- [Core concepts](/guide/concepts) — companies, procurement, documents, and events
- [Getting started](/guide/getting-started) — install and first run
- [Feature guides](/guide/) — dashboard, procurement, documents, calendar, backup, and more
- [FAQ](/guide/faq) — common issues and fixes

### I develop or integrate

Architecture, data flow, and API specifications.

- [Architecture](/developer/architecture) — tech stack and project structure
- [Developer setup](/developer/setup) — Docker, environment, running the project
- [Testing guide](/developer/testing) — unit, integration, and e2e
- [Technical internals](/developer/features/security) — security, upload, sync, backup, trash, updater
- [API reference](/reference/) — GraphQL and REST specs per feature

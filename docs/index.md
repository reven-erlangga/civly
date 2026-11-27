---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "Civly"
  text: "Asset Management Platform"
  tagline: "Offline-first desktop app for companies, procurement, documents, and backup"
  actions:
    - theme: brand
      text: Architecture Overview
      link: /developer/architecture
    - theme: alt
      text: Getting Started
      link: /guide/getting-started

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

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Rust + Rocket + async-graphql |
| **Database** | PostgreSQL (SeaORM + sqlx) |
| **Cache** | Redis (caching, idempotency) |
| **Document Store** | MongoDB (document metadata & extracted text) |
| **Desktop** | Tauri 2 + Svelte 5 + TailwindCSS 4 |

## Quick Links

- [Architecture Overview](/developer/architecture) — Tech stack, project structure, request flow
- [Developer Setup](/developer/setup) — Docker, environment, running the project
- [Testing Guide](/developer/testing) — Test infrastructure, patterns, coverage
- [Security Architecture](/developer/features/security) — Auth model, XSS protection, file upload validation

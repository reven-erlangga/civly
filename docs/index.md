---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "Civly"
  text: "Asset Management Platform"
  tagline: "Desktop application for managing company assets, procurement, and maintenance tickets"
  actions:
    - theme: brand
      text: Architecture Overview
      link: /developer/architecture
    - theme: alt
      text: Getting Started
      link: /guide/getting-started

features:
  - title: Asset & Procurement Management
    details: Complete lifecycle management for company assets, procurements, contracts, and vendor relationships with multi-tenant isolation
  - title: Ticket & Maintenance
    details: Issue tracking with priority clustering, status workflow, and attachment management
  - title: License Activation
    details: Device-bound license system with JWT authentication, token rotation, and online sync as the subscription benefit
  - title: Backup & Restore
    details: Automated database backup and restore with downloadable dump files
  - title: Offline-First Desktop
    details: Built with Tauri + Svelte 5, designed for desktop use with local-first data sync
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

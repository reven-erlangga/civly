# Procurement Feature

The Procurement feature manages construction/government procurement projects end-to-end: general data, officer contacts, milestones (tasks), assets, documents, events, and audit trails.

## Creating a Procurement

1. Open **Pengadaan** in the sidebar, click **Buat Proyek Baru**.
2. Complete the 3-step wizard:
   - **Overview** — name (required), description, provider name, priority, category, currency, location, progress.
   - **Plan** — budget (required) and dates (start, deadline).
   - **Pengadaan** — officer name/title (required), phone, email, notes.
3. Save — the item is stored locally (SQLite) immediately and synced to the backend when online.

## Detail View

Click a procurement to open its detail page:

- **General info** — description, provider, budget, dates, location, notes (fields without data are hidden).
- **Officer card** — name, title, and phone/email quick actions (only when present).
- **Documents** — upload, open, share, print, lock (PIN), and delete per file.
- **Tasks (Milestones)** — add/toggle/edit/delete, synced as milestones.
- **Assets** — name, specification, quantity, unit.
- **Events** — schedule follow-up meetings linked to the procurement.
- **Activity timeline** — audit trail of changes.

## Right-click Menu

Cards and detail items support right-click: **Open, Properties, Edit, Audit Log, Delete** (delete requires confirmation).

## Documents

- **Licensed**: uploads go to the backend (`/api/upload`), viewable via their URL (ImageKit) with real PDF preview.
- **Unlicensed**: files are tracked locally with optional PIN encryption.
- Actions per file: **Open** (preview/external viewer), **Share** (copy link + open), **Print** (open in viewer), **Delete**.

## Sync

All CRUD is offline-first: local SQLite first, then GraphQL sync with idempotency keys. Deletes are tombstoned locally until the backend confirms.

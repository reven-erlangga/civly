# Ticket Database Schema

The ticketing module relies on two main tables: `tickets` for issue metadata and `assets` for linked attachment logs.

## 1. `tickets` Table
Stores issues details, auto-computed priority levels, and UUID lists of linked attachments.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | `PRIMARY KEY` | Unique ticket identifier |
| `title` | `VARCHAR(255)` | `NOT NULL` | Ticket issue title |
| `description` | `TEXT` | | Detailed explanation of the incident |
| `status` | `VARCHAR(50)` | `NOT NULL` | TicketStatus enum (OPEN, IN_PROGRESS, RESOLVED, CLOSED) |
| `priority` | `VARCHAR(50)` | `NOT NULL` | TicketPriority enum (LOW, MEDIUM, HIGH, CRITICAL) |
| `company_id` | `UUID` | | Linked corporate account UUID |
| `attachment_asset_ids` | `UUID[]` | `NOT NULL` | Postgres array column referencing asset IDs |
| `created_by` | `VARCHAR(255)` | `NOT NULL` | User identifier who created the ticket |
| `created_at` | `TIMESTAMPTZ` | | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | | Modification timestamp |

## 2. `assets` Table
Tracks files uploaded to the ImageKit CDN.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | `PRIMARY KEY` | Unique asset identifier |
| `name` | `VARCHAR(255)` | `NOT NULL` | Original filename |
| `file_path` | `VARCHAR(500)` | `NOT NULL` | CDN path reference |
| `file_size` | `INTEGER` | `NOT NULL` | File size in bytes |
| `mime_type` | `VARCHAR(100)` | `NOT NULL` | Media type (e.g. image/png, application/pdf) |
| `created_at` | `TIMESTAMPTZ` | | Creation timestamp |

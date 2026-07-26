# Planning — Civly App

> Setiap phase berisi implementasi, **unit test** (uji fungsi service secara langsung), dan **feature test** (uji alur end-to-end melalui GraphQL resolver).

---

## Phase 1: Activation Foundation

**Status**: ✅ Selesai

Fitur aktivasi mendaftarkan perangkat client ke sistem menggunakan license key. 1 key = 1 PC. Admin generate key dengan nama PC + pengguna, client submit key + device fingerprint, sistem bind.

### Aktivasi Perangkat

```mermaid
sequenceDiagram
    participant Admin
    participant ActivationService
    participant Client
    participant Service

    Admin->>ActivationService: Input PC Name & Personal Name
    ActivationService->>ActivationService: Generate Activation Key (CIV-XXXX-XXXX-XXXX)
    ActivationService-->>Admin: Activation Key

    Client->>ActivationService: Submit Activation Key
    Client->>Client: Generate Device Fingerprint
    Client->>ActivationService: Register Fingerprint

    ActivationService->>ActivationService: Store Activation Key & Fingerprint
    ActivationService-->>Client: Activation Success

    Client->>Service: Request Access
    Service->>ActivationService: Validate Fingerprint
    ActivationService-->>Service: Valid / Invalid

    alt Fingerprint Valid
        Service-->>Client: Access Granted
    else Fingerprint Invalid
        Service-->>Client: Access Denied
    end
```

### Revoke Aktivasi

```mermaid
sequenceDiagram
    participant Admin
    participant ActivationService
    participant Client
    participant Service

    Admin->>ActivationService: Revoke Client Activation
    ActivationService->>ActivationService: Mark Activation as Revoked
    ActivationService->>ActivationService: Mark Fingerprint as Revoked

    Client->>Service: Request Access
    Service->>ActivationService: Validate Fingerprint
    ActivationService-->>Service: Revoked

    Service-->>Client: Access Denied

    Note over Client,ActivationService: Client must reactivate using a new activation key
```

### Implementasi

| File | Deskripsi |
|------|-----------|
| `src/features/activation/service.rs` | Flat `LicenseKey` struct, `create_license_key`, `activate_license`, `heartbeat_license`, `unbind_license_key`, `revoke_license_key`, `get_tier` |
| `src/features/activation/mod.rs` | GraphQL resolvers: `licenseKeys`, `licenseDetail`, `generateLicenseKey`, `revokeLicenseKey`, `unbindLicenseKey`, `activateLicense`, `heartbeatLicense` |
| `src/features/activation/middleware.rs` | `PcFingerprint` — extract fingerprint dari HTTP headers |
| `migrations/20260620000003_simplify_activation.sql` | Drop `registered_pcs`, flatten ke `license_keys` |

### Unit Test

```
File: src/features/activation/tests.rs
```

| Test Case | Deskripsi |
|-----------|-----------|
| `test_license_lifecycle` | Generate → activate (bind FP-A) → tier Subscription → re-activate same FP → reject different FP → heartbeat match → heartbeat mismatch → unbind → re-activate FP-B → revoke → heartbeat fail → list all keys |

### Feature Test

| Test Case | Deskripsi |
|-----------|-----------|
| E2E: Generate via GraphQL | `generateLicenseKey(pcName, licenseeName)` → verify response fields |
| E2E: Client activation flow | `activateLicense(code, deviceFingerprint, appVersion)` → verify `status: "success"` |
| E2E: Revoked key blocks access | `revokeLicenseKey(id)` → `heartbeatLicense(code, fp, ver)` → verify `error_code: "key_revoked"` |
| E2E: Unbind enables re-binding | `unbindLicenseKey(id)` → `activateLicense(code, newFp, ver)` → success |

---

## Phase 2: Banner Enhancement — Meta, ShowOnce & Schedule

**Status**: ✅ Selesai

Banner Management menampilkan informasi/pengumuman ke client. Banner memiliki periode tayang (`startAt` / `endAt`) dan field `meta` (JSONB) untuk konfigurasi dinamis seperti `showOnce`.

### Alur Banner dengan ShowOnce

```mermaid
sequenceDiagram
    actor Admin
    participant BannerService
    actor Client

    Admin->>BannerService: Create Banner (title, content, startAt, endAt, meta)
    Admin->>BannerService: Publish Banner (isActive = true)

    Client->>BannerService: Get Active Banners (with fingerprint)

    BannerService->>BannerService: Validate Schedule (now between startAt & endAt)

    alt Banner Not Active / Outside Schedule
        BannerService-->>Client: No Banner
    else Banner Active
        BannerService->>BannerService: Check meta.showOnce

        alt showOnce = true
            BannerService->>BannerService: Check View Activity (by fingerprint)

            alt Already Viewed
                BannerService-->>Client: No Banner
            else Not Viewed
                BannerService-->>Client: Display Banner
                BannerService->>BannerService: Record View Activity
            end

        else showOnce = false
            BannerService-->>Client: Display Banner
        end
    end
```

### Implementasi

| Task | Deskripsi |
|------|-----------|
| Migration: add `meta` column | `ALTER TABLE banners ADD COLUMN meta JSONB DEFAULT '{}'` |
| Migration: create `banner_views` | Table `(id, banner_id, device_fingerprint, viewed_at)` — track showOnce |
| Update `Banner` struct | Add `meta: Option<serde_json::Value>` |
| Update `CreateBannerInput` / `UpdateBannerInput` | Add `meta` field |
| Add `find_active_for_client` | Filter by schedule + showOnce + view activity |
| Add `record_view` | Insert into `banner_views` |

### Unit Test

| Test Case | Deskripsi |
|-----------|-----------|
| `test_banner_meta_crud` | Create banner with `meta: {"showOnce": true}` → verify meta persisted → update meta → verify |
| `test_banner_schedule_filter` | Create 3 banners (past, active, future) → `find_active_for_client` returns only active one |
| `test_banner_show_once` | Create showOnce banner → first call returns banner → record view → second call returns nothing |
| `test_banner_show_once_different_device` | Two different fingerprints → both see the showOnce banner independently |

### Feature Test

| Test Case | Deskripsi |
|-----------|-----------|
| E2E: Create banner with meta | `createBanner(input)` with meta → verify `meta` field in response |
| E2E: Active banners respect schedule | Banner with `startAt` tomorrow → not returned in `banners(isActive: true)` |
| E2E: ShowOnce per device | Client A calls → gets banner → calls again → empty. Client B calls → gets banner |
| E2E: Subscription emits updates | Subscribe → create new banner → verify stream receives it |

---

## Phase 3: Ticket — Fingerprint Gate, Ticket Number & REST API

**Status**: ✅ Selesai

Ticket Management untuk client melaporkan kendala. **Hanya perangkat aktif** yang bisa membuat ticket. Setiap ticket memiliki nomor unik yang di-generate otomatis.

### Alur

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant ActivationService
    participant TicketService

    Client->>API: Create Ticket + Fingerprint
    API->>ActivationService: Validate Fingerprint

    alt Fingerprint Active
        ActivationService-->>API: Valid
        API->>TicketService: Create Ticket
        TicketService->>TicketService: Generate Ticket Number
        TicketService-->>API: Ticket Created
        API-->>Client: Success
    else Fingerprint Revoked / Not Found
        ActivationService-->>API: Invalid
        API-->>Client: Activation Required
    end
```

### Implementasi

| Task | Deskripsi |
|------|----------|
| Migration: `ticket_number` + `ticket_number_seq` | Add column + sequence table for daily auto-increment `TKT-YYYYMMDD-XXXX` |
| Update `Ticket` struct | Add `ticket_number: Option<String>` field + GraphQL resolver |
| Ticket number generation | `generate_ticket_number()` using `INSERT ON CONFLICT UPDATE` on sequence table |
| Fingerprint gate | `require_active_fingerprint()` — checks Subscription tier via `get_tier()` |
| DRY `TICKET_COLS` | Single constant for all SQL column lists |
| GraphQL: fingerprint on create/update | `createTicket` and `updateTicket` mutations now require active fingerprint |
| REST API: `GET /api/tickets` | Paginated list with query params: `page`, `limit`, `sort`, `filter_status`, `filter_priority`, `filter_title_like`, `filter_created_by` |
| REST API: `GET /api/tickets/<id>` | Fetch single ticket by UUID |
| REST API: `GET /api/tickets/number/<number>` | Fetch single ticket by ticket number |
| REST API: `POST /api/tickets` | Create ticket (requires active fingerprint via `X-*` headers) |
| REST API: `PUT /api/tickets/<id>` | Update ticket (requires active fingerprint) |
| REST API: `DELETE /api/tickets/<id>` | Delete ticket |

### Unit Test

| Test Case | Deskripsi |
|-----------|----------|
| `test_ticket_number_generation` | Create ticket → verify `ticket_number` is set, format `TKT-YYYYMMDD-XXXX` (17 chars) |
| `test_ticket_number_sequence` | Create 2 tickets same day → numbers increment (seq +1) |
| `test_fingerprint_gate_rejects_basic` | `require_active_fingerprint(pool, None)` when no active key → error |
| `test_ticket_service_crud` | Create → verify ticket_number set → update → fetch by ID → fetch by ticket_number → delete |

### Feature Test

| Test Case | Deskripsi |
|-----------|----------|
| E2E: Create ticket with active fingerprint | `POST /api/tickets` with valid FP headers → success, ticket_number returned |
| E2E: Create ticket without fingerprint | `POST /api/tickets` without FP headers → error "Activation Required" |
| E2E: Update ticket via REST | `PUT /api/tickets/<id>` with valid FP → success |
| E2E: List tickets paginated | `GET /api/tickets?page=1&limit=10` → returns paginated response with data + meta |
| E2E: Get ticket by number | `GET /api/tickets/number/TKT-...` → returns ticket |
| E2E: List tickets returns ticket_number | `listTickets` GraphQL → each ticket has `ticketNumber` field |

---

## Phase 4: Procurement — Documents, Milestones & Assets

**Status**: ✅ Selesai

Procurement Management mengelola pengadaan. Setiap procurement dapat memiliki dokumen, milestone, dan asset.

### Relasi Data

```text
Company/Client (1)
    │
    └── Procurement (N)
            │
            ├── Documents (N)  → Upload via ImageKit
            ├── Milestones (N)
            └── Assets (N)
```

### Create Procurement

```mermaid
sequenceDiagram
    participant User
    participant API
    participant CompanyService
    participant ProcurementService

    User->>API: Create Procurement + Company ID

    API->>CompanyService: Validate Company

    alt Company Found
        CompanyService-->>API: Valid
        API->>ProcurementService: Create Procurement
        ProcurementService-->>API: Procurement Created
        API-->>User: Success
    else Company Not Found
        CompanyService-->>API: Not Found
        API-->>User: Error
    end
```

### Add Procurement Document

```mermaid
sequenceDiagram
    participant User
    participant API
    participant ProcurementService
    participant ImageKitService

    User->>API: Upload Document (file)
    API->>ProcurementService: Validate Procurement

    alt Procurement Found
        ProcurementService-->>API: Valid
        API->>ImageKitService: Upload & Convert to WebP
        ImageKitService-->>API: File URL
        API->>ProcurementService: Save Document Record
        ProcurementService-->>API: Document Created
        API-->>User: Success
    else Procurement Not Found
        ProcurementService-->>API: Not Found
        API-->>User: Error
    end
```

### Add Procurement Milestone

```mermaid
sequenceDiagram
    participant User
    participant API
    participant ProcurementService
    participant MilestoneService

    User->>API: Add Milestone

    API->>ProcurementService: Validate Procurement

    alt Procurement Found
        ProcurementService-->>API: Valid
        API->>MilestoneService: Create Milestone
        MilestoneService-->>API: Milestone Created
        API-->>User: Success
    else Procurement Not Found
        ProcurementService-->>API: Not Found
        API-->>User: Error
    end
```

### Add Procurement Asset

```mermaid
sequenceDiagram
    participant User
    participant API
    participant ProcurementService
    participant AssetService

    User->>API: Add Asset

    API->>ProcurementService: Validate Procurement

    alt Procurement Found
        ProcurementService-->>API: Valid
        API->>AssetService: Create Asset
        AssetService-->>API: Asset Created
        API-->>User: Success
    else Procurement Not Found
        ProcurementService-->>API: Not Found
        API-->>User: Error
    end
```

### Implementasi

| Task | Deskripsi |
|------|-----------|
| Migration: `procurement_documents` | Table: `(id, procurement_id, document_name, document_type, file_url, file_size, mime_type, uploaded_by, created_at)` |
| Migration: `procurement_milestones` | Table: `(id, procurement_id, name, description, target_date, actual_date, progress, status, created_at, updated_at)` |
| Migration: `procurement_assets` | Table: `(id, procurement_id, asset_name, specification, quantity, unit, created_at, updated_at)` |
| Document service | Upload via ImageKit (WebP enforcement), store URL + metadata |
| Milestone service | CRUD + progress tracking |
| Asset service | CRUD |
| GraphQL resolvers | `addProcurementDocument`, `addProcurementMilestone`, `addProcurementAsset`, `procurementDocuments`, `procurementMilestones`, `procurementAssets` |
| Contact censorship | Gunakan service contact untuk sensor data sensitif pada dokumen |

### Unit Test

| Test Case | Deskripsi |
|-----------|-----------|
| `test_document_crud` | Create document record → find by procurement → verify fields → delete |
| `test_milestone_progress` | Create milestone → update progress 50% → update actual_date → status complete |
| `test_asset_crud` | Create asset → list by procurement → update quantity → delete |
| `test_procurement_cascade` | Create procurement → add doc + milestone + asset → delete procurement → verify cascade |

### Feature Test

| Test Case | Deskripsi |
|-----------|-----------|
| E2E: Upload procurement document | `addProcurementDocument(procurementId, input)` → verify document linked to procurement |
| E2E: Document with invalid procurement | `addProcurementDocument(fakeId, input)` → error "Procurement Not Found" |
| E2E: List milestones by procurement | `procurementMilestones(procurementId)` → returns ordered milestones |
| E2E: Full procurement lifecycle | Create procurement → add doc → add milestone → add asset → verify `procurementDetail` returns all |

---

## Phase 5: Chatbot — Fingerprint Validation

**Status**: ✅ Selesai (tier-based access control sudah aktif)

Chatbot untuk client mendapatkan bantuan. Hanya perangkat aktif (Subscription tier) yang bisa mengakses.

### Alur

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant ActivationService
    participant ChatbotService
    participant AIProvider

    Client->>API: Send Message + Fingerprint

    API->>ActivationService: Validate Fingerprint (get_tier)

    alt Tier = Subscription
        ActivationService-->>API: Valid

        API->>ChatbotService: Process Message
        ChatbotService->>AIProvider: Generate Response
        AIProvider-->>ChatbotService: AI Response

        ChatbotService-->>API: Chat Response
        API-->>Client: Success
    else Tier = Basic / No Fingerprint
        ActivationService-->>API: Invalid
        API-->>Client: Activation Required
    end
```

### Implementasi

Sudah terimplementasi. Setiap resolver (`chat`, `chatHistory`, `documents`, `saveDocument`) memvalidasi:
1. Extract `PcFingerprint` dari context
2. `ActivationService::get_tier(pool, fingerprint)` → harus `Subscription`
3. Reject dengan error message jika Basic/missing fingerprint

### Unit Test

| Test Case | Deskripsi |
|-----------|-----------|
| `test_chatbot_tier_gate` | `get_tier(pool, None)` → Basic → chat should be rejected |
| `test_chatbot_active_access` | `get_tier(pool, Some("active-fp"))` → Subscription → chat proceeds |

### Feature Test

| Test Case | Deskripsi |
|-----------|-----------|
| E2E: Chat without fingerprint | `chat(message)` without header → error "Missing PC fingerprint" |
| E2E: Chat with Basic tier | Fingerprint present but no active key → error "not available in Basic Tier" |
| E2E: Chat with active device | Active FP → `chat(message)` → returns AI response string |
| E2E: Chat history gated | `chatHistory` with active FP → returns message list |

---

## Phase 6: Backup & Restore — Server Sync

**Status**: 🔨 Dasar sudah ada (local file backup + tier gate), remote server sync belum

Backup & Restore digunakan untuk mencadangkan dan memulihkan database sistem. Fitur ini **memerlukan aktivasi aktif** karena proses backup perlu terkoneksi ke **server backup remote** untuk menyimpan file cadangan secara aman.

### Alur Backup ke Server Remote

```mermaid
sequenceDiagram
    participant Admin
    participant API
    participant ActivationService
    participant BackupService
    participant BackupServer

    Admin->>API: Trigger Backup + Fingerprint
    API->>ActivationService: Validate Fingerprint (get_tier)

    alt Tier = Subscription
        ActivationService-->>API: Valid
        API->>BackupService: Run Backup
        BackupService->>BackupService: Export All Tables to JSON
        BackupService->>BackupServer: Upload Backup File
        BackupServer-->>BackupService: Upload Success + Remote URL
        BackupService->>BackupService: Save Backup Record
        BackupService-->>API: Backup Created
        API-->>Admin: Success
    else Tier = Basic / No Fingerprint
        ActivationService-->>API: Invalid
        API-->>Admin: Activation Required
    end
```

### Alur Restore dari Server Remote

```mermaid
sequenceDiagram
    participant Admin
    participant API
    participant ActivationService
    participant BackupService
    participant BackupServer

    Admin->>API: Restore Backup (id) + Fingerprint
    API->>ActivationService: Validate Fingerprint (get_tier)

    alt Tier = Subscription
        ActivationService-->>API: Valid
        API->>BackupService: Run Restore
        BackupService->>BackupServer: Download Backup File
        BackupServer-->>BackupService: Backup File Content
        BackupService->>BackupService: Truncate Tables
        BackupService->>BackupService: Insert from JSON (topological order)
        BackupService->>BackupService: Mark Backup as Restored
        BackupService-->>API: Restore Complete
        API-->>Admin: Success
    else Tier = Basic / No Fingerprint
        ActivationService-->>API: Invalid
        API-->>Admin: Activation Required
    end
```

### Implementasi

| Task | Deskripsi |
|------|----------|
| Fix fingerprint validation | Ganti `get_tier(pool, None)` → `get_tier(pool, Some(fingerprint))` pada semua resolver |
| Migration: add `remote_url` column | `ALTER TABLE backups ADD COLUMN remote_url TEXT` — URL di server backup |
| Backup server config | Environment variable `BACKUP_SERVER_URL` untuk remote endpoint |
| Upload to remote server | HTTP multipart upload setelah local dump selesai |
| Download from remote server | Fetch backup file dari server saat restore |
| Update `DbDump` | Tambahkan table: `license_keys`, `banners`, `banner_views` |
| Auto backup schedule | Background worker (sudah ada, 12 jam) — tambahkan upload ke remote |
| Backup history query | `backups` query — sudah ada, tambahkan filter by status |
| Delete backup | Hapus dari local + remote server |

### Unit Test

| Test Case | Deskripsi |
|-----------|----------|
| `test_backup_includes_all_tables` | Run backup → verify `DbDump` includes `license_keys`, `banners`, `banner_views` |
| `test_backup_fingerprint_gate` | `get_tier(pool, None)` → Basic → backup rejected |
| `test_backup_active_fp_allows` | `get_tier(pool, Some("active-fp"))` → Subscription → backup proceeds |
| `test_restore_from_local` | Backup → restore → verify data integrity |
| `test_restore_updates_status` | Restore → backup record `status = restored`, `restored_at` set |
| `test_remote_upload` | Mock remote server → trigger backup → verify upload called with correct payload |
| `test_remote_download_restore` | Mock remote server → restore → verify download + data restored |

### Feature Test

| Test Case | Deskripsi |
|-----------|----------|
| E2E: Trigger backup with active device | `triggerBackup` with valid FP → success, backup record returned |
| E2E: Trigger backup without activation | `triggerBackup` without FP / Basic tier → error "Activation Required" |
| E2E: Restore backup | `restoreBackup(id)` with valid FP → `true`, data restored |
| E2E: Restore with invalid backup id | `restoreBackup(fakeId)` → error "Backup not found" |
| E2E: List backups | `backups` query → returns ordered list with status, remote_url |
| E2E: Delete backup | `deleteBackup(id)` → removed from local + remote + DB |

---

## Ringkasan Phase

| Phase | Fitur | Status | Dependency |
|-------|-------|--------|------------|
| 1 | Activation Foundation | ✅ Selesai | — |
| 2 | Banner Meta & ShowOnce + Caching | ✅ Selesai | Phase 1 (fingerprint untuk view tracking) |
| 3 | Ticket Fingerprint Gate + REST API | ✅ Selesai | Phase 1 (fingerprint validation) |
| 4 | Procurement Docs/Milestones/Assets | ✅ Selesai | Phase 1 (opsional), ImageKit |
| 5 | Chatbot Fingerprint Validation | ✅ Selesai | Phase 1 (sudah terintegrasi) |
| 6 | Backup & Restore Server Sync | 🔨 Perlu remote server + fingerprint fix | Phase 1 (fingerprint validation) |

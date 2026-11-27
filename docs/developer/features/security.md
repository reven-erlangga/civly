# Security Architecture

## Overview

Security is implemented in layers:

1. **Transport:** CORS configuration, CSP headers (Tauri)
2. **Authentication:** JWT + Device Fingerprint (TokenGuard)
3. **Authorization:** AdminUser roles, client-scoped tenant isolation
4. **Input Validation:** File type whitelist, magic bytes, XSS sanitization
5. **Tier gating (client-side):** only online sync is gated; the backend has no license/activation concept.

## Authentication Flow

- **Access token:** JWT signed by the backend, sent as `Authorization: Bearer <JWT>`.
- **Refresh token:** stored SHA-256 hashed; each use consumes the old token and issues a new pair (rotation).
- **Device fingerprint:** sent per request via `X-Machine-UUID`, `X-Motherboard-UUID`, `X-CPU-ID`,
  `X-System-UUID`, `X-Disk-Serial`, `X-MAC-Address`. Used to scope per-device features
  (sticky notes, banner views), not for licensing.
- **No license key / activation step exists in the backend.** Tier gating lives in the
  desktop client and only gates online sync.

### TokenGuard (`features/auth/guard.rs`)

GraphQL guard applied to all protected resolvers:

```rust
#[Object(guard = "TokenGuard::new()")]
impl CompanyMutation { ... }
```

**Validation steps:**
1. Extract `Authorization: Bearer <token>` from request
2. Verify JWT signature & expiration
3. Extract `device_fingerprint` from claims
4. Compare with `X-PC-Fingerprint` header from request
5. Reject if fingerprint doesn't match (prevents token theft)

### JWT Token Details

| Claim | Type | Description |
|-------|------|-------------|
| `sub` | UUID | Subject identifier |
| `fp` | String | Device fingerprint claim (when present) |
| `exp` | UNIX timestamp | 24 hours from issuance |
| `iat` | UNIX timestamp | Issued at |

### Token Rotation

Refresh tokens are SHA-256 hashed before storage. Each use consumes the old token and issues a new pair (rotation). Consumed tokens cannot be reused.

## Public vs Protected Endpoints

### Public (No Auth Required)

| Endpoint | Reason |
|----------|--------|
| `active_banners` | Client banner display |
| `mark_banner_viewed` | View tracking |
| `banners_stream` | Banner subscription |
| `health` | Health check |
| `logs` | Debug logging |
| `metrics` | System monitoring |
| `upload_auth` | ImageKit auth (no-op) |
| `compress_pdf` | Utility |

### Protected (TokenGuard Required)

All mutation operations (create, update, delete) across ALL features plus sensitive read queries (companies, procurements, documents, etc.)

## Tenant Isolation

### AdminUser (`features/procurement/auth.rs`)

```rust
pub struct AdminUser {
    pub id: uuid::Uuid,
    pub username: String,
    pub client_id: Option<uuid::Uuid>,
    pub role: String,
}
```

**Access rules:**
- `superadmin` (client_id = None): Full access to all clients
- `admin` (client_id = Some(id)): Access restricted to own client only
- `has_client_access(target_id)`: Checks if user can access a client's data

### Enforcement

Data queries filter by `client_id` in the service layer:

```rust
let models = if admin_user.is_superadmin() {
    ProcurementRepository::find_active_all(state).await?
} else {
    let all = ProcurementRepository::find_by_client(state, admin_user.client_id?).await?;
    all.into_iter().filter(|p| p.deleted_at.is_none()).collect()
};
```

## XSS Prevention

### Stored XSS Protection

Input fields are sanitized before storage:

**Banner title/content** (`features/banner/service.rs`):
```rust
let sanitized_title = sanitize_html(&title);
let sanitized_content = sanitize_html(&content);
```

**Document metadata** (`features/document/service.rs`):
```rust
let safe_file_name = sanitize_html(&input.file_name);
let safe_file_path = sanitize_html(&input.file_path);
let safe_file_url = sanitize_html(&input.file_url);
```

### Sanitizer (`services/sanitize.rs`)

The HTML sanitizer (no regex dependency) removes:

| Category | Examples |
|----------|----------|
| **Dangerous tags** | `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`, `<form>` |
| **Event handlers** | `onerror=`, `onclick=`, `onload=`, `onmouseover=`, `onsubmit=` |
| **Protocols** | `javascript:` in href/src |

## File Upload Security

### Validation (`services/upload_validator.rs`)

Two-layer validation:

**1. Extension Whitelist:**
- ✅ PDF (.pdf)
- ✅ PNG (.png)
- ✅ JPEG (.jpg, .jpeg)
- ✅ DOCX (.docx)
- ✅ XLSX (.xlsx)
- ❌ All other extensions rejected

**2. Magic Bytes Validation:**
```rust
// Check file header matches declared extension
PDF:   0x25, 0x50, 0x44, 0x46       ("%PDF")
PNG:   0x89, 0x50, 0x4E, 0x47       (PNG header)
JPEG:  0xFF, 0xD8, 0xFF              (SOI marker)
ZIP:   0x50, 0x4B, 0x03, 0x04       (DOCX/XLSX)
```

Applied to both REST (`POST /api/upload`) and GraphQL (`upload_file`) endpoints.

### Size Limit

REST endpoint: 50 MB (`rocket::data::ByteUnit::Megabyte(50)`)

## REST API Security

### Upload API

`POST /api/upload` accepts multipart form-data with file type validation. The endpoint has **no auth guard** — the signed upload token is the access control mechanism.

## CORS

Configured in `app/src/cors.rs` with Rocket's CORS fairing. Allows cross-origin requests from Tauri desktop client and web frontend.

## Penetration Test Fixes

The following critical vulnerabilities were identified and fixed:

| # | Finding | Severity | Fix |
|---|---------|----------|-----|
| 1 | Auth Bypass — 25+ unauthenticated operations | CRITICAL 9.8 | Added `TokenGuard` to all mutation & sensitive query resolvers |
| 2 | Stored XSS in Banners | CRITICAL 9.6 | HTML sanitization on title/content |
| 3 | Stored XSS via createDocument | CRITICAL 9.3 | HTML sanitization on document metadata |
| 4 | Unrestricted File Upload | HIGH | Extension whitelist + magic bytes validation |
| 5 | IDOR / Data Exposure (2 High, 5 Medium) | HIGH/MEDIUM | TokenGuard on data queries + tenant isolation |
| 6 | AdminUser nil fallback bypass | CRITICAL | `resolve_admin` now returns error instead of nil superadmin |
